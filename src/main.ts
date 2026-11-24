import { Plugin, TFile, TFolder, WorkspaceWindow } from "obsidian";
import { buildMediahideCss } from "./css";
import {
	findPureMediaFolders,
	getEffectiveAllowedExtensions,
	VaultFileNode,
	VaultFolderNode,
} from "./filter";
import {
	DEFAULT_SETTINGS,
	MediahideSettings,
	MediahideSettingTab,
	normalizeSettings,
} from "./settings";

const STYLE_ELEMENT_ID = "mediahide-styles";
const VAULT_REFRESH_DEBOUNCE_MS = 100;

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

	private styleElements = new Map<Document, HTMLStyleElement>();
	private lastAppliedCss = "";
	private refreshTimer: number | null = null;
	private isUnloaded = false;

	async onload(): Promise<void> {
		this.isUnloaded = false;
		await this.loadSettings();

		this.addSettingTab(new MediahideSettingTab(this.app, this));

		// Apply file-hiding CSS immediately to avoid any startup flicker.
		this.ensureStyleElement(document);
		this.applyStyles(false);

		this.registerEvent(
			this.app.workspace.on("window-open", (_win: WorkspaceWindow, windowObj: Window) => {
				if (this.isUnloaded) {
					return;
				}
				const styleEl = this.ensureStyleElement(windowObj.document);
				styleEl.textContent = this.lastAppliedCss;
			}),
		);

		this.registerEvent(
			this.app.workspace.on("window-close", (_win: WorkspaceWindow, windowObj: Window) => {
				this.removeStyleElement(windowObj.document);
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

		for (const styleEl of this.styleElements.values()) {
			styleEl.remove();
		}
		this.styleElements.clear();
		this.lastAppliedCss = "";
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

		const { extensions } = getEffectiveAllowedExtensions(this.settings.allowedExtensions);
		let hiddenFolders: string[] = [];

		if (includeFolders && this.settings.hidePureMediaFolders) {
			const rootFolder = this.app.vault.getRoot();
			hiddenFolders = findPureMediaFolders(toVaultFolderNode(rootFolder), extensions);
		}

		const css = buildMediahideCss(extensions, hiddenFolders);
		if (css === this.lastAppliedCss) {
			return;
		}

		this.lastAppliedCss = css;
		this.ensureStyleElement(document);
		for (const styleEl of this.styleElements.values()) {
			styleEl.textContent = css;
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

	private ensureStyleElement(doc: Document): HTMLStyleElement {
		const existing = this.styleElements.get(doc);
		if (existing && existing.isConnected) {
			return existing;
		}

		const stale = doc.getElementById(STYLE_ELEMENT_ID);
		if (stale) {
			stale.remove();
		}

		const styleEl = doc.createElement("style");
		styleEl.id = STYLE_ELEMENT_ID;
		doc.head.appendChild(styleEl);
		this.styleElements.set(doc, styleEl);
		return styleEl;
	}

	private removeStyleElement(doc: Document): void {
		const existing = this.styleElements.get(doc);
		if (existing) {
			existing.remove();
			this.styleElements.delete(doc);
		}
	}
}
