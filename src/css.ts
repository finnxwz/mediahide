import { DEFAULT_ALLOWED_EXTENSIONS } from "./filter";

export const FILE_EXPLORER_SCOPE = '.workspace-leaf-content[data-type="file-explorer"]';

/**
 * Escapes a string for safe embedding inside a double-quoted CSS attribute
 * selector value: `[attr="<escaped>"]`.
 */
export function escapeCssString(value: string): string {
	let result = "";
	for (let i = 0; i < value.length; i++) {
		const ch = value[i];
		switch (ch) {
			case "\\":
				result += "\\\\";
				break;
			case '"':
				result += '\\"';
				break;
			case "\n":
				result += "\\a ";
				break;
			case "\r":
				result += "\\d ";
				break;
			case "\f":
				result += "\\c ";
				break;
			case "\0":
				result += "\\fffd ";
				break;
			default:
				result += ch;
		}
	}
	return result;
}

/**
 * Builds the stylesheet rules that hide non-whitelisted files (and optionally
 * pure-media folders) exclusively inside the Obsidian file explorer.
 */
export function buildMediahideCss(
	allowedExtensions: readonly string[],
	hiddenFolderPaths: readonly string[] = [],
): string {
	const effectiveExtensions =
		allowedExtensions.length > 0 ? allowedExtensions : DEFAULT_ALLOWED_EXTENSIONS;

	const notClauses = effectiveExtensions
		.map((ext) => `:not([data-path$=".${escapeCssString(ext)}" i])`)
		.join("");

	const rules: string[] = [
		`${FILE_EXPLORER_SCOPE} .nav-file:has(> .nav-file-title${notClauses}) {\n\tdisplay: none !important;\n}`,
	];

	if (hiddenFolderPaths.length > 0) {
		const folderSelectors = hiddenFolderPaths
			.map(
				(folderPath) =>
					`${FILE_EXPLORER_SCOPE} .nav-folder:has(> .nav-folder-title[data-path="${escapeCssString(folderPath)}"])`,
			)
			.join(",\n");

		rules.push(`${folderSelectors} {\n\tdisplay: none !important;\n}`);
	}

	return rules.join("\n\n");
}
