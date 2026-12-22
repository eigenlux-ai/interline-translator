/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Backup_Import_ReplacesInputs */

const zh_backup_import_replaces = /** @type {(inputs: Backup_Import_ReplacesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`导入会替换当前的所有设置。`)
};

const zh_tw2_backup_import_replaces = /** @type {(inputs: Backup_Import_ReplacesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`匯入會取代目前的所有設定。`)
};

const en_backup_import_replaces = /** @type {(inputs: Backup_Import_ReplacesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Importing replaces all current settings.`)
};

const ja_backup_import_replaces = /** @type {(inputs: Backup_Import_ReplacesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`読み込むと、現在の設定はすべて置き換えられます。`)
};

const ko_backup_import_replaces = /** @type {(inputs: Backup_Import_ReplacesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`가져오면 현재 설정이 모두 대체됩니다.`)
};

const fr_backup_import_replaces = /** @type {(inputs: Backup_Import_ReplacesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`L’importation remplace tous les réglages actuels.`)
};

const de_backup_import_replaces = /** @type {(inputs: Backup_Import_ReplacesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Beim Import werden alle aktuellen Einstellungen ersetzt.`)
};

const es_backup_import_replaces = /** @type {(inputs: Backup_Import_ReplacesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Al importar se reemplazan todos los ajustes actuales.`)
};

const ru_backup_import_replaces = /** @type {(inputs: Backup_Import_ReplacesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Импорт заменит все текущие настройки.`)
};

const pt_backup_import_replaces = /** @type {(inputs: Backup_Import_ReplacesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`A importação substitui todas as configurações atuais.`)
};

const it_backup_import_replaces = /** @type {(inputs: Backup_Import_ReplacesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`L’importazione sostituisce tutte le impostazioni attuali.`)
};

const ar_backup_import_replaces = /** @type {(inputs: Backup_Import_ReplacesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`يستبدل الاستيراد جميع الإعدادات الحالية.`)
};

/**
* | output |
* | --- |
* | "Importing replaces all current settings." |
*
* @param {Backup_Import_ReplacesInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const backup_import_replaces = /** @type {((inputs?: Backup_Import_ReplacesInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Backup_Import_ReplacesInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_backup_import_replaces(inputs)
	if (locale === "zh-TW") return zh_tw2_backup_import_replaces(inputs)
	if (locale === "en") return en_backup_import_replaces(inputs)
	if (locale === "ja") return ja_backup_import_replaces(inputs)
	if (locale === "ko") return ko_backup_import_replaces(inputs)
	if (locale === "fr") return fr_backup_import_replaces(inputs)
	if (locale === "de") return de_backup_import_replaces(inputs)
	if (locale === "es") return es_backup_import_replaces(inputs)
	if (locale === "ru") return ru_backup_import_replaces(inputs)
	if (locale === "pt") return pt_backup_import_replaces(inputs)
	if (locale === "it") return it_backup_import_replaces(inputs)
	return ar_backup_import_replaces(inputs)
});