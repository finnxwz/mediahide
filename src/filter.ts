export const DEFAULT_ALLOWED_EXTENSIONS = ["md", "canvas", "base"] as const;

export interface VaultFileNode {
	kind: "file";
	path: string;
}

export interface VaultFolderNode {
	kind: "folder";
	path: string;
	isRoot: boolean;
	children: ReadonlyArray<VaultFileNode | VaultFolderNode>;
}

export interface EffectiveExtensionsResult {
	extensions: string[];
	usedFallback: boolean;
}

function hasInvalidExtensionChar(value: string): boolean {
	for (let i = 0; i < value.length; i++) {
		const code = value.charCodeAt(i);
		// Reject ASCII control characters (0x00-0x1F, 0x7F) and path separators ('/' 0x2F, '\\' 0x5C).
		if (code <= 0x1f || code === 0x7f || code === 0x2f || code === 0x5c) {
			return true;
		}
	}
	return false;
}

/**
 * Parses a comma-, semicolon-, or whitespace-separated list of file extensions.
 * Leading and trailing dots are stripped, entries are lowercased, invalid
 * entries (containing path separators or control chars) are dropped, and
 * duplicates are removed while preserving order.
 */
export function parseExtensions(raw: string): string[] {
	const seen = new Set<string>();
	const result: string[] = [];

	for (const token of raw.split(/[,;\s]+/)) {
		const cleaned = token.trim().toLowerCase().replace(/^\.+|\.+$/g, "");
		if (!cleaned || hasInvalidExtensionChar(cleaned)) {
			continue;
		}
		if (!seen.has(cleaned)) {
			seen.add(cleaned);
			result.push(cleaned);
		}
	}

	return result;
}

/**
 * Returns the effective whitelist of visible extensions.
 * Falls back to DEFAULT_ALLOWED_EXTENSIONS if the user input contains no valid
 * extensions, preventing all notes from disappearing accidentally.
 */
export function getEffectiveAllowedExtensions(raw: string): EffectiveExtensionsResult {
	const parsed = parseExtensions(raw);
	if (parsed.length === 0) {
		return {
			extensions: [...DEFAULT_ALLOWED_EXTENSIONS],
			usedFallback: true,
		};
	}
	return {
		extensions: parsed,
		usedFallback: false,
	};
}

export function formatExtensions(extensions: readonly string[]): string {
	return extensions.join(", ");
}

/**
 * Checks whether a vault file path matches the allowed-extensions whitelist.
 * Matches case-insensitively against the file name suffix (`.ext`), supporting
 * compound extensions such as `excalidraw.md`.
 */
export function isPathVisible(path: string, allowedExtensions: readonly string[]): boolean {
	const slashIndex = path.lastIndexOf("/");
	const fileName = (slashIndex >= 0 ? path.slice(slashIndex + 1) : path).toLowerCase();

	return allowedExtensions.some((ext) => {
		const normalized = ext.trim().toLowerCase().replace(/^\.+|\.+$/g, "");
		if (!normalized) {
			return false;
		}
		return fileName.endsWith(`.${normalized}`);
	});
}

interface FolderAnalysis {
	hasVisibleContent: boolean;
	hasHiddenFile: boolean;
	pureMediaPaths: string[];
}

function analyzeFolder(
	folder: VaultFolderNode,
	allowedExtensions: readonly string[],
): FolderAnalysis {
	// Genuinely empty folders (e.g., newly created folders) must stay visible.
	if (folder.children.length === 0) {
		return {
			hasVisibleContent: true,
			hasHiddenFile: false,
			pureMediaPaths: [],
		};
	}

	let hasVisibleContent = false;
	let hasHiddenFile = false;
	const childPureMediaPaths: string[] = [];

	for (const child of folder.children) {
		if (child.kind === "file") {
			if (isPathVisible(child.path, allowedExtensions)) {
				hasVisibleContent = true;
			} else {
				hasHiddenFile = true;
			}
		} else {
			const childResult = analyzeFolder(child, allowedExtensions);
			if (childResult.hasVisibleContent) {
				hasVisibleContent = true;
			}
			if (childResult.hasHiddenFile) {
				hasHiddenFile = true;
			}
			childPureMediaPaths.push(...childResult.pureMediaPaths);
		}
	}

	if (!folder.isRoot && !hasVisibleContent && hasHiddenFile) {
		// Hiding this topmost pure-media folder automatically hides its subtree.
		return {
			hasVisibleContent: false,
			hasHiddenFile: true,
			pureMediaPaths: [folder.path],
		};
	}

	return {
		hasVisibleContent,
		hasHiddenFile,
		pureMediaPaths: childPureMediaPaths,
	};
}

/**
 * Finds the topmost folders in the vault tree that contain at least one file
 * and recursively contain ONLY hidden (non-whitelisted) files.
 * Genuinely empty folders and folders containing empty subfolders are never
 * returned, and the vault root is never returned.
 */
export function findPureMediaFolders(
	root: VaultFolderNode,
	allowedExtensions: readonly string[],
): string[] {
	const result = analyzeFolder(root, allowedExtensions);
	return result.pureMediaPaths.sort((a, b) => a.localeCompare(b));
}
