import { App, PluginSettingTab, Setting } from "obsidian";
import {
	DEFAULT_ALLOWED_EXTENSIONS,
	formatExtensions,
	getEffectiveAllowedExtensions,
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

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		const t = getTranslations(this.plugin.settings.language);

		new Setting(containerEl)
			.setName(t.languageName)
			.setDesc(t.languageDesc)
			.addDropdown((dropdown) => {
				for (const [code, label] of Object.entries(LANGUAGE_LABELS)) {
					dropdown.addOption(code, label);
				}
				dropdown
					.setValue(this.plugin.settings.language)
					.onChange(async (value) => {
						if (!isLanguageCode(value)) {
							return;
						}
						this.plugin.settings.language = value;
						await this.plugin.saveSettings();
						this.display();
					});
			});

		let warningEl: HTMLElement | null = null;
		const updateWarningVisibility = (rawValue: string): void => {
			if (!warningEl) {
				return;
			}
			const { usedFallback } = getEffectiveAllowedExtensions(rawValue);
			warningEl.toggleClass("is-hidden", !usedFallback);
		};

		new Setting(containerEl)
			.setName(t.allowedExtensionsName)
			.setDesc(t.allowedExtensionsDesc)
			.addText((text) => {
				text.inputEl.addClass("mediahide-extensions-input");
				text.setPlaceholder(t.allowedExtensionsPlaceholder)
					.setValue(this.plugin.settings.allowedExtensions)
					.onChange(async (value) => {
						this.plugin.settings.allowedExtensions = value;
						updateWarningVisibility(value);
						await this.plugin.saveSettings();
						this.plugin.applyStyles();
					});
			})
			.addExtraButton((button) => {
				button
					.setIcon("rotate-ccw")
					.setTooltip(t.resetDefaultsTooltip)
					.onClick(async () => {
						this.plugin.settings.allowedExtensions = DEFAULT_SETTINGS.allowedExtensions;
						await this.plugin.saveSettings();
						this.plugin.applyStyles();
						this.display();
					});
			});

		warningEl = containerEl.createDiv({
			cls: "mediahide-warning",
			text: t.emptyWhitelistWarning,
		});
		updateWarningVisibility(this.plugin.settings.allowedExtensions);

		new Setting(containerEl)
			.setName(t.hidePureMediaFoldersName)
			.setDesc(t.hidePureMediaFoldersDesc)
			.addToggle((toggle) => {
				toggle
					.setValue(this.plugin.settings.hidePureMediaFolders)
					.onChange(async (value) => {
						this.plugin.settings.hidePureMediaFolders = value;
						await this.plugin.saveSettings();
						this.plugin.applyStyles();
					});
			});
	}
}
