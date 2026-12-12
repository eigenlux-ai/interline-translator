/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Settings_Translation_TitleInputs */

const zh_settings_translation_title = /** @type {(inputs: Settings_Translation_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`翻译`)
};

const zh_tw2_settings_translation_title = /** @type {(inputs: Settings_Translation_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`翻譯`)
};

const en_settings_translation_title = /** @type {(inputs: Settings_Translation_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Translation`)
};

const ja_settings_translation_title = /** @type {(inputs: Settings_Translation_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`翻訳`)
};

const ko_settings_translation_title = /** @type {(inputs: Settings_Translation_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`번역`)
};

const fr_settings_translation_title = /** @type {(inputs: Settings_Translation_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Traduction`)
};

const de_settings_translation_title = /** @type {(inputs: Settings_Translation_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Übersetzung`)
};

const es_settings_translation_title = /** @type {(inputs: Settings_Translation_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Traducción`)
};

const ru_settings_translation_title = /** @type {(inputs: Settings_Translation_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Перевод`)
};

const pt_settings_translation_title = /** @type {(inputs: Settings_Translation_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tradução`)
};

const it_settings_translation_title = /** @type {(inputs: Settings_Translation_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Traduzione`)
};

const ar_settings_translation_title = /** @type {(inputs: Settings_Translation_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`الترجمة`)
};

/**
* | output |
* | --- |
* | "Translation" |
*
* @param {Settings_Translation_TitleInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const settings_translation_title = /** @type {((inputs?: Settings_Translation_TitleInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Settings_Translation_TitleInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_settings_translation_title(inputs)
	if (locale === "zh-TW") return zh_tw2_settings_translation_title(inputs)
	if (locale === "en") return en_settings_translation_title(inputs)
	if (locale === "ja") return ja_settings_translation_title(inputs)
	if (locale === "ko") return ko_settings_translation_title(inputs)
	if (locale === "fr") return fr_settings_translation_title(inputs)
	if (locale === "de") return de_settings_translation_title(inputs)
	if (locale === "es") return es_settings_translation_title(inputs)
	if (locale === "ru") return ru_settings_translation_title(inputs)
	if (locale === "pt") return pt_settings_translation_title(inputs)
	if (locale === "it") return it_settings_translation_title(inputs)
	return ar_settings_translation_title(inputs)
});