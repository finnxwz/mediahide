import { Plugin, TFile, TFolder, WorkspaceWindow } from "obsidian";
import {
	findPureMediaFolders,
	getEffectiveAllowedExtensions,
	isPathVisible,
	VaultFileNode,
	VaultFolderNode,
} from "./filter";
import {
	DEFAULT_SETTINGS,
	MediahideSettings,
	MediahideSettingTab,
	normalizeSettings,
} from "./settings";

const BODY_ENABLED_CLASS = "mediahide-enabled";
const ITEM_HIDDEN_CLASS = "mediahide-hidden";
const FILE_EXPLORER_VIEW_TYPE = "file-explorer";
const VAULT_REFRESH_DEBOUNCE_MS = 50;

function isElementNode(node: Node): node is HTMLElement {
	return node.nodeType === Node.ELEMENT_NODE;
}

function toVaultFolderNode(folder: TFolder): VaultFolderNode {
	const children: Array<VaultFileNode | VaultFolderNode> = [];

	for (const child of folder.children) {
		if (child instanceof TFolder) {
			children.push(toVaultFolderNode(child));
		} else if (child instanceof TFile) {
			children.push({
				kind: "file",
				path: child.path,
			});
		}
	}

	return {
		kind: "folder",
		path: folder.path,
		isRoot: folder.isRoot(),
		children,
	};
}

export default class MediahidePlugin extends Plugin {
	settings: MediahideSettings = { ...DEFAULT_SETTINGS };

	private allowedExtensions: string[] = [];
	private hiddenFolderPaths = new Set<string>();
	private trackedDocuments = new Set<Document>();
	private containerObservers = new Map<HTMLElement, MutationObserver>();
	private refreshTimer: number | null = null;
	private isUnloaded = false;

	async onload(): Promise<void> {
		this.isUnloaded = false;
		await this.loadSettings();

		this.addSettingTab(new MediahideSettingTab(this.app, this));

		this.enableDocument(document);
		this.recomputeFilterState(false);
		this.syncFileExplorers();

		this.registerEvent(
			this.app.workspace.on("layout-change", () => {
				if (this.isUnloaded) {
					return;
				}
				this.syncFileExplorers();
			}),
		);

		this.registerEvent(
			this.app.workspace.on("window-open", (_win: WorkspaceWindow, windowObj: Window) => {
				if (this.isUnloaded) {
					return;
				}
				this.enableDocument(windowObj.document);
				this.syncFileExplorers();
			}),
		);

		this.registerEvent(
			this.app.workspace.on("window-close", (_win: WorkspaceWindow, windowObj: Window) => {
				this.cleanupDocument(windowObj.document);
			}),
		);

		// Register vault listeners only after layout is ready to avoid
		// firing once per file during initial vault indexing.
		this.app.workspace.onLayoutReady(() => {
			if (this.isUnloaded) {
				return;
			}

			this.applyStyles(true);

			const onVaultChange = (): void => {
				if (!this.settings.hidePureMediaFolders) {
					return;
				}
				this.scheduleRefresh();
			};

			this.registerEvent(this.app.vault.on("create", onVaultChange));
			this.registerEvent(this.app.vault.on("delete", onVaultChange));
			this.registerEvent(this.app.vault.on("rename", onVaultChange));
		});
	}

	onunload(): void {
		this.isUnloaded = true;

		if (this.refreshTimer !== null) {
			window.clearTimeout(this.refreshTimer);
			this.refreshTimer = null;
		}

		for (const observer of this.containerObservers.values()) {
			observer.disconnect();
		}
		this.containerObservers.clear();

		for (const doc of Array.from(this.trackedDocuments)) {
			this.cleanupDocument(doc);
		}
		this.trackedDocuments.clear();
		this.hiddenFolderPaths.clear();
	}

	async loadSettings(): Promise<void> {
		const loadedData: unknown = await this.loadData();
		this.settings = normalizeSettings(loadedData);
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
	}

	applyStyles(includeFolders = true): void {
		if (this.isUnloaded) {
			return;
		}
		this.recomputeFilterState(includeFolders);
		this.syncFileExplorers();
	}

	private recomputeFilterState(includeFolders: boolean): void {
		const { extensions } = getEffectiveAllowedExtensions(this.settings.allowedExtensions);
		this.allowedExtensions = extensions;

		if (includeFolders && this.settings.hidePureMediaFolders) {
			const rootFolder = this.app.vault.getRoot();
			this.hiddenFolderPaths = new Set(
				findPureMediaFolders(toVaultFolderNode(rootFolder), extensions),
			);
		} else {
			this.hiddenFolderPaths = new Set();
		}
	}

	private scheduleRefresh(): void {
		if (this.refreshTimer !== null) {
			window.clearTimeout(this.refreshTimer);
		}
		this.refreshTimer = window.setTimeout(() => {
			this.refreshTimer = null;
			this.applyStyles(true);
		}, VAULT_REFRESH_DEBOUNCE_MS);
	}

	private enableDocument(doc: Document): void {
		this.trackedDocuments.add(doc);
		doc.body?.classList.add(BODY_ENABLED_CLASS);
	}

	private cleanupDocument(doc: Document): void {
		doc.body?.classList.remove(BODY_ENABLED_CLASS);
		for (const el of Array.from(doc.querySelectorAll(`.${ITEM_HIDDEN_CLASS}`))) {
			el.classList.remove(ITEM_HIDDEN_CLASS);
		}

		for (const [container, observer] of Array.from(this.containerObservers.entries())) {
			if (container.ownerDocument === doc) {
				observer.disconnect();
				this.containerObservers.delete(container);
			}
		}
		this.trackedDocuments.delete(doc);
	}

	private syncFileExplorers(): void {
		const activeContainers = new Set<HTMLElement>();

		for (const leaf of this.app.workspace.getLeavesOfType(FILE_EXPLORER_VIEW_TYPE)) {
			const container = leaf.view.containerEl;
			activeContainers.add(container);
			this.enableDocument(container.ownerDocument);

			if (!this.containerObservers.has(container)) {
				const observer = new MutationObserver((mutations) => {
					this.handleMutations(mutations);
				});
				observer.observe(container, {
					childList: true,
					subtree: true,
					attributes: true,
					attributeFilter: ["data-path"],
				});
				this.containerObservers.set(container, observer);
			}

			this.syncSubtree(container);
		}

		for (const [container, observer] of Array.from(this.containerObservers.entries())) {
			if (!activeContainers.has(container) || !container.isConnected) {
				observer.disconnect();
				this.containerObservers.delete(container);
			}
		}
	}

	private handleMutations(mutations: MutationRecord[]): void {
		if (this.isUnloaded) {
			return;
		}

		for (const mutation of mutations) {
			if (mutation.type === "attributes") {
				if (!isElementNode(mutation.target)) {
					continue;
				}
				const item = mutation.target.closest(".nav-file, .nav-folder");
				if (item && isElementNode(item)) {
					this.syncItem(item);
				}
				continue;
			}

			for (const node of Array.from(mutation.addedNodes)) {
				if (!isElementNode(node)) {
					continue;
				}
				this.syncSubtree(node);
			}
		}
	}

	private syncSubtree(root: HTMLElement): void {
		if (root.classList.contains("nav-file") || root.classList.contains("nav-folder")) {
			this.syncItem(root);
		}

		const items = root.querySelectorAll(".nav-file, .nav-folder");
		for (let i = 0; i < items.length; i++) {
			const item = items[i];
			if (isElementNode(item)) {
				this.syncItem(item);
			}
		}
	}

	private syncItem(item: HTMLElement): void {
		if (item.classList.contains("nav-file")) {
			const titleEl = item.querySelector(":scope > .nav-file-title");
			const path = titleEl?.getAttribute("data-path");
			const shouldHide =
				typeof path === "string" &&
				path.length > 0 &&
				!isPathVisible(path, this.allowedExtensions);
			item.classList.toggle(ITEM_HIDDEN_CLASS, shouldHide);
			return;
		}

		if (item.classList.contains("nav-folder")) {
			const titleEl = item.querySelector(":scope > .nav-folder-title");
			const path = titleEl?.getAttribute("data-path");
			const shouldHide = Boolean(path && this.hiddenFolderPaths.has(path));
			item.classList.toggle(ITEM_HIDDEN_CLASS, shouldHide);
		}
	}
}
