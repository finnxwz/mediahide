import { describe, expect, it } from "vitest";
import {
	DEFAULT_ALLOWED_EXTENSIONS,
	findPureMediaFolders,
	formatExtensions,
	getEffectiveAllowedExtensions,
	isPathVisible,
	parseExtensions,
	VaultFileNode,
	VaultFolderNode,
} from "../src/filter";

function file(path: string): VaultFileNode {
	return { kind: "file", path };
}

function folder(
	path: string,
	children: ReadonlyArray<VaultFileNode | VaultFolderNode>,
	isRoot = false,
): VaultFolderNode {
	return { kind: "folder", path, isRoot, children };
}

describe("parseExtensions", () => {
	it("parses comma-, semicolon-, and whitespace-separated extensions", () => {
		expect(parseExtensions("md, canvas; base\npdf  txt")).toEqual([
			"md",
			"canvas",
			"base",
			"pdf",
			"txt",
		]);
	});

	it("normalizes casing, strips leading/trailing dots, and deduplicates", () => {
		expect(parseExtensions(".MD, ..Canvas., md, BASE, .md")).toEqual([
			"md",
			"canvas",
			"base",
		]);
	});

	it("preserves compound extensions and rejects path separators and control characters", () => {
		expect(
			parseExtensions("excalidraw.md, bad/ext, worse\\ext, bad\u0000ext, bad\u007fext, c++"),
		).toEqual(["excalidraw.md", "c++"]);
	});

	it("returns an empty array for blank or dot-only input", () => {
		expect(parseExtensions("   , ... ; .. ")).toEqual([]);
	});
});

describe("getEffectiveAllowedExtensions", () => {
	it("returns parsed extensions when input is valid", () => {
		expect(getEffectiveAllowedExtensions("md, pdf")).toEqual({
			extensions: ["md", "pdf"],
			usedFallback: false,
		});
	});

	it("falls back to defaults when input contains no valid extensions", () => {
		expect(getEffectiveAllowedExtensions("   ")).toEqual({
			extensions: [...DEFAULT_ALLOWED_EXTENSIONS],
			usedFallback: true,
		});
	});
});

describe("formatExtensions", () => {
	it("joins extensions with a comma and space", () => {
		expect(formatExtensions(DEFAULT_ALLOWED_EXTENSIONS)).toBe("md, canvas, base");
	});
});

describe("isPathVisible", () => {
	const defaults = [...DEFAULT_ALLOWED_EXTENSIONS];

	it("keeps default Obsidian note types visible regardless of case", () => {
		expect(isPathVisible("Note.md", defaults)).toBe(true);
		expect(isPathVisible("folder/UPPERCASE.MD", defaults)).toBe(true);
		expect(isPathVisible("diagrams/Board.canvas", defaults)).toBe(true);
		expect(isPathVisible("tables/Projects.base", defaults)).toBe(true);
		expect(isPathVisible("drawings/Sketch.excalidraw.md", defaults)).toBe(true);
	});

	it("hides photos, videos, GIFs, audio, PDFs, and extensionless files", () => {
		expect(isPathVisible("Pasted image 20261128.png", defaults)).toBe(false);
		expect(isPathVisible("media/photo.JPG", defaults)).toBe(false);
		expect(isPathVisible("media/clip.mp4", defaults)).toBe(false);
		expect(isPathVisible("media/anim.gif", defaults)).toBe(false);
		expect(isPathVisible("media/voice.mp3", defaults)).toBe(false);
		expect(isPathVisible("docs/manual.pdf", defaults)).toBe(false);
		expect(isPathVisible("README", defaults)).toBe(false);
	});

	it("checks only the filename, not parent folder names", () => {
		expect(isPathVisible("archive.md/photo.png", defaults)).toBe(false);
		expect(isPathVisible("folder.png/note.md", defaults)).toBe(true);
	});

	it("respects custom whitelisted extensions", () => {
		expect(isPathVisible("docs/manual.pdf", ["md", "pdf"])).toBe(true);
		expect(isPathVisible("boards/main.canvas", ["md", "pdf"])).toBe(false);
	});
});

describe("findPureMediaFolders", () => {
	const defaults = [...DEFAULT_ALLOWED_EXTENSIONS];

	it("hides folders that contain only hidden files", () => {
		const root = folder(
			"/",
			[
				file("Index.md"),
				folder("Attachments", [file("Attachments/a.png"), file("Attachments/b.mp4")]),
			],
			true,
		);

		expect(findPureMediaFolders(root, defaults)).toEqual(["Attachments"]);
	});

	it("keeps genuinely empty folders (including newly created folders) visible", () => {
		const root = folder(
			"/",
			[
				folder("New Folder", []),
				folder("Parent", [folder("Parent/Empty Child", [])]),
			],
			true,
		);

		expect(findPureMediaFolders(root, defaults)).toEqual([]);
	});

	it("keeps a folder visible when it has hidden files plus an empty subfolder", () => {
		const root = folder(
			"/",
			[
				folder("Workspace", [
					file("Workspace/screenshot.png"),
					folder("Workspace/Drafts", []),
				]),
			],
			true,
		);

		expect(findPureMediaFolders(root, defaults)).toEqual([]);
	});

	it("returns only the topmost pure-media folder for nested media subtrees", () => {
		const root = folder(
			"/",
			[
				folder("Media", [
					folder("Media/2025", [file("Media/2025/a.jpg")]),
					folder("Media/2026", [file("Media/2026/b.gif")]),
				]),
			],
			true,
		);

		expect(findPureMediaFolders(root, defaults)).toEqual(["Media"]);
	});

	it("hides only the pure-media subfolder inside a mixed folder", () => {
		const root = folder(
			"/",
			[
				folder("Project", [
					file("Project/overview.md"),
					folder("Project/assets", [file("Project/assets/hero.webp")]),
				]),
			],
			true,
		);

		expect(findPureMediaFolders(root, defaults)).toEqual(["Project/assets"]);
	});

	it("never hides the vault root even if it contains only media files", () => {
		const root = folder("/", [file("solo.png"), folder("Pics", [file("Pics/x.jpg")])], true);

		expect(findPureMediaFolders(root, defaults)).toEqual(["Pics"]);
	});

	it("updates pure-media folder detection when custom extensions are whitelisted", () => {
		const root = folder(
			"/",
			[
				folder("PDFs", [file("PDFs/book.pdf")]),
				folder("Images", [file("Images/cover.png")]),
			],
			true,
		);

		expect(findPureMediaFolders(root, defaults)).toEqual(["Images", "PDFs"]);
		expect(findPureMediaFolders(root, ["md", "canvas", "base", "pdf"])).toEqual(["Images"]);
	});
});
