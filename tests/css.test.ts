import { describe, expect, it } from "vitest";
import { buildMediahideCss, escapeCssString, FILE_EXPLORER_SCOPE } from "../src/css";

describe("escapeCssString", () => {
	it("leaves ordinary paths untouched", () => {
		expect(escapeCssString("Attachments/My Photos (2026)")).toBe(
			"Attachments/My Photos (2026)",
		);
	});

	it("escapes quotes, backslashes, and control characters safely", () => {
		expect(escapeCssString('Media/Quote "1" \\ Test\nLine')).toBe(
			'Media/Quote \\"1\\" \\\\ Test\\a Line',
		);
	});
});

describe("buildMediahideCss", () => {
	it("scopes file hiding strictly to the file explorer using case-insensitive whitelist selectors", () => {
		const css = buildMediahideCss(["md", "canvas", "base"]);

		expect(css).toContain(
			`${FILE_EXPLORER_SCOPE} .nav-file:has(> .nav-file-title:not([data-path$=".md" i]):not([data-path$=".canvas" i]):not([data-path$=".base" i]))`,
		);
		expect(css).toContain("display: none !important;");
		expect(css).not.toContain(".nav-folder");
	});

	it("includes escaped folder rules when hidden folder paths are provided", () => {
		const css = buildMediahideCss(["md"], ["Attachments", 'Project/Pics "Raw"']);

		expect(css).toContain(
			`${FILE_EXPLORER_SCOPE} .nav-folder:has(> .nav-folder-title[data-path="Attachments"])`,
		);
		expect(css).toContain(
			`${FILE_EXPLORER_SCOPE} .nav-folder:has(> .nav-folder-title[data-path="Project/Pics \\"Raw\\""])`,
		);
	});

	it("falls back to default extensions if called with an empty list", () => {
		const css = buildMediahideCss([]);

		expect(css).toContain(':not([data-path$=".md" i])');
		expect(css).toContain(':not([data-path$=".canvas" i])');
		expect(css).toContain(':not([data-path$=".base" i])');
	});
});
