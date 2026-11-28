import { App, PluginSettingTab, type SettingDefinitionItem } from "obsidian";
import {
	DEFAULT_ALLOWED_EXTENSIONS,
	formatExtensions,
	getEffectiveAllowedExtensions,
	parseExtensions,
} from "./filter";
import {
	DEFAULT_LANGUAGE,
	getTranslations,
	isLanguageCode,
	LANGUAGE_LABELS,
	LanguageCode,
} from "./i18n";
import type MediahidePlugin from "./main";

export interface MediahideSettings {
	language: LanguageCode;
	allowedExtensions: string;
	hidePureMediaFolders: boolean;
}

export const DEFAULT_SETTINGS: MediahideSettings = {
	language: DEFAULT_LANGUAGE,
	allowedExtensions: formatExtensions(DEFAULT_ALLOWED_EXTENSIONS),
	hidePureMediaFolders: false,
};

export function normalizeSettings(raw: unknown): MediahideSettings {
	if (!raw || typeof raw !== "object") {
		return { ...DEFAULT_SETTINGS };
	}

	const data = raw as Record<string, unknown>;
	return {
		language: isLanguageCode(data.language) ? data.language : DEFAULT_SETTINGS.language,
		allowedExtensions:
			typeof data.allowedExtensions === "string"
				? data.allowedExtensions
				: DEFAULT_SETTINGS.allowedExtensions,
		hidePureMediaFolders:
			typeof data.hidePureMediaFolders === "boolean"
				? data.hidePureMediaFolders
				: DEFAULT_SETTINGS.hidePureMediaFolders,
	};
}

export class MediahideSettingTab extends PluginSettingTab {
	private readonly plugin: MediahidePlugin;

	constructor(app: App, plugin: MediahidePlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		const t = getTranslations(this.plugin.settings.language);

		return [
			{
				name: t.languageName,
				desc: t.languageDesc,
				control: {
					type: "dropdown",
					key: "language",
					defaultValue: DEFAULT_SETTINGS.language,
					options: LANGUAGE_LABELS,
				},
			},
			{
				name: t.allowedExtensionsName,
				desc: t.allowedExtensionsDesc,
				control: {
					type: "text",
					key: "allowedExtensions",
					defaultValue: DEFAULT_SETTINGS.allowedExtensions,
					placeholder: t.allowedExtensionsPlaceholder,
					validate: (value) => {
						const { usedFallback } = getEffectiveAllowedExtensions(value);
						if (usedFallback) {
							return t.emptyWhitelistWarning;
						}
					},
				},
			},
			{
				name: t.resetDefaultsName,
				desc: t.resetDefaultsDesc,
				disabled: () =>
					formatExtensions(parseExtensions(this.plugin.settings.allowedExtensions)) ===
					DEFAULT_SETTINGS.allowedExtensions,
				action: () => {
					void this.resetAllowedExtensions();
				},
			},
			{
				name: t.hidePureMediaFoldersName,
				desc: t.hidePureMediaFoldersDesc,
				control: {
					type: "toggle",
					key: "hidePureMediaFolders",
					defaultValue: DEFAULT_SETTINGS.hidePureMediaFolders,
				},
			},
		];
	}

	getControlValue(key: string): unknown {
		switch (key) {
			case "language":
				return this.plugin.settings.language;
			case "allowedExtensions":
				return this.plugin.settings.allowedExtensions;
			case "hidePureMediaFolders":
				return this.plugin.settings.hidePureMediaFolders;
			default:
				return undefined;
		}
	}

	async setControlValue(key: string, value: unknown): Promise<void> {
		if (key === "language") {
			if (!isLanguageCode(value)) {
				return;
			}
			this.plugin.settings.language = value;
			await this.plugin.saveSettings();
			this.update();
			return;
		}

		if (key === "allowedExtensions" && typeof value === "string") {
			this.plugin.settings.allowedExtensions = value;
			await this.plugin.saveSettings();
			this.plugin.applyStyles();
			this.refreshDomState();
			return;
		}

		if (key === "hidePureMediaFolders" && typeof value === "boolean") {
			this.plugin.settings.hidePureMediaFolders = value;
			await this.plugin.saveSettings();
			this.plugin.applyStyles();
		}
	}

	private async resetAllowedExtensions(): Promise<void> {
		this.plugin.settings.allowedExtensions = DEFAULT_SETTINGS.allowedExtensions;
		await this.plugin.saveSettings();
		this.plugin.applyStyles();
		this.update();
	}
}
