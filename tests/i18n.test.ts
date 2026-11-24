import { describe, expect, it } from "vitest";
import {
	DEFAULT_LANGUAGE,
	getTranslations,
	isLanguageCode,
	LANGUAGE_LABELS,
	LanguageCode,
} from "../src/i18n";

describe("i18n", () => {
	it("defaults to English", () => {
		expect(DEFAULT_LANGUAGE).toBe("en");
	});

	it("supports English, German, French, and Spanish with complete translations", () => {
		const codes: LanguageCode[] = ["en", "de", "fr", "es"];

		expect(Object.keys(LANGUAGE_LABELS)).toEqual(codes);

		for (const code of codes) {
			expect(isLanguageCode(code)).toBe(true);
			const strings = getTranslations(code);
			for (const value of Object.values(strings)) {
				expect(typeof value).toBe("string");
				expect(value.trim().length).toBeGreaterThan(0);
			}
		}
	});

	it("rejects unknown language codes", () => {
		expect(isLanguageCode("it")).toBe(false);
		expect(isLanguageCode("")).toBe(false);
		expect(isLanguageCode(null)).toBe(false);
		expect(isLanguageCode(undefined)).toBe(false);
		expect(isLanguageCode(42)).toBe(false);
	});
});
