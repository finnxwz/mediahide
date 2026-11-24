export type LanguageCode = "en" | "de" | "fr" | "es";

export const DEFAULT_LANGUAGE: LanguageCode = "en";

export const LANGUAGE_LABELS: Record<LanguageCode, string> = {
	en: "English",
	de: "Deutsch",
	fr: "Français",
	es: "Español",
};

export interface TranslationStrings {
	languageName: string;
	languageDesc: string;
	allowedExtensionsName: string;
	allowedExtensionsDesc: string;
	allowedExtensionsPlaceholder: string;
	resetDefaultsTooltip: string;
	emptyWhitelistWarning: string;
	hidePureMediaFoldersName: string;
	hidePureMediaFoldersDesc: string;
}

const TRANSLATIONS: Record<LanguageCode, TranslationStrings> = {
	en: {
		languageName: "Language",
		languageDesc: "Choose the language for the plugin settings.",
		allowedExtensionsName: "Visible file extensions",
		allowedExtensionsDesc:
			"Only files with these extensions remain visible in the file explorer. All other files (photos, videos, GIFs, audio, PDFs, etc.) are hidden. Separate entries with commas or spaces.",
		allowedExtensionsPlaceholder: "md, canvas, base",
		resetDefaultsTooltip: "Reset to defaults",
		emptyWhitelistWarning:
			"No valid extensions entered — keeping defaults (md, canvas, base) active so your notes stay visible.",
		hidePureMediaFoldersName: "Hide pure-media folders",
		hidePureMediaFoldersDesc:
			"Also hide folders that contain only hidden files. Genuinely empty folders (such as newly created folders) always remain visible.",
	},
	de: {
		languageName: "Sprache",
		languageDesc: "Wähle die Sprache für die Plugin-Einstellungen.",
		allowedExtensionsName: "Sichtbare Dateiendungen",
		allowedExtensionsDesc:
			"Nur Dateien mit diesen Endungen bleiben im Datei-Explorer sichtbar. Alle anderen Dateien (Fotos, Videos, GIFs, Audio, PDFs usw.) werden ausgeblendet. Mehrere Einträge durch Komma oder Leerzeichen trennen.",
		allowedExtensionsPlaceholder: "md, canvas, base",
		resetDefaultsTooltip: "Auf Standard zurücksetzen",
		emptyWhitelistWarning:
			"Keine gültigen Endungen angegeben – die Standardwerte (md, canvas, base) bleiben aktiv, damit deine Notizen sichtbar bleiben.",
		hidePureMediaFoldersName: "Reine Medien-Ordner ebenfalls ausblenden",
		hidePureMediaFoldersDesc:
			"Blendet zusätzlich Ordner aus, die ausschließlich ausgeblendete Dateien enthalten. Wirklich leere Ordner (z. B. neu erstellte Ordner) bleiben immer sichtbar.",
	},
	fr: {
		languageName: "Langue",
		languageDesc: "Choisissez la langue des paramètres du plugin.",
		allowedExtensionsName: "Extensions de fichiers visibles",
		allowedExtensionsDesc:
			"Seuls les fichiers portant ces extensions restent visibles dans l'explorateur de fichiers. Tous les autres fichiers (photos, vidéos, GIF, audio, PDF, etc.) sont masqués. Séparez les entrées par des virgules ou des espaces.",
		allowedExtensionsPlaceholder: "md, canvas, base",
		resetDefaultsTooltip: "Réinitialiser par défaut",
		emptyWhitelistWarning:
			"Aucune extension valide saisie — les valeurs par défaut (md, canvas, base) restent actives afin que vos notes restent visibles.",
		hidePureMediaFoldersName: "Masquer les dossiers purement multimédias",
		hidePureMediaFoldersDesc:
			"Masque également les dossiers contenant uniquement des fichiers masqués. Les dossiers réellement vides (comme les dossiers nouvellement créés) restent toujours visibles.",
	},
	es: {
		languageName: "Idioma",
		languageDesc: "Elige el idioma de la configuración del plugin.",
		allowedExtensionsName: "Extensiones de archivo visibles",
		allowedExtensionsDesc:
			"Solo los archivos con estas extensiones permanecen visibles en el explorador de archivos. Todos los demás archivos (fotos, videos, GIF, audio, PDF, etc.) se ocultan. Separa las entradas con comas o espacios.",
		allowedExtensionsPlaceholder: "md, canvas, base",
		resetDefaultsTooltip: "Restablecer valores predeterminados",
		emptyWhitelistWarning:
			"No se ingresaron extensiones válidas — se mantienen los valores predeterminados (md, canvas, base) para que tus notas sigan visibles.",
		hidePureMediaFoldersName: "Ocultar carpetas solo de medios",
		hidePureMediaFoldersDesc:
			"También oculta las carpetas que contienen únicamente archivos ocultos. Las carpetas realmente vacías (como las recién creadas) siempre permanecen visibles.",
	},
};

export function isLanguageCode(value: unknown): value is LanguageCode {
	return typeof value === "string" && value in TRANSLATIONS;
}

export function getTranslations(language: LanguageCode): TranslationStrings {
	return TRANSLATIONS[language] ?? TRANSLATIONS[DEFAULT_LANGUAGE];
}
