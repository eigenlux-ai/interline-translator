/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Options_Nav_Cache_HintInputs */

const zh_options_nav_cache_hint = /** @type {(inputs: Options_Nav_Cache_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`已缓存译文`)
};

const zh_tw2_options_nav_cache_hint = /** @type {(inputs: Options_Nav_Cache_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`已快取譯文`)
};

const en_options_nav_cache_hint = /** @type {(inputs: Options_Nav_Cache_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stored translations`)
};

const ja_options_nav_cache_hint = /** @type {(inputs: Options_Nav_Cache_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`保存済みの翻訳`)
};

const ko_options_nav_cache_hint = /** @type {(inputs: Options_Nav_Cache_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`저장된 번역`)
};

const fr_options_nav_cache_hint = /** @type {(inputs: Options_Nav_Cache_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Traductions enregistrées`)
};

const de_options_nav_cache_hint = /** @type {(inputs: Options_Nav_Cache_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Gespeicherte Übersetzungen`)
};

const es_options_nav_cache_hint = /** @type {(inputs: Options_Nav_Cache_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Traducciones guardadas`)
};

const ru_options_nav_cache_hint = /** @type {(inputs: Options_Nav_Cache_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Сохранённые переводы`)
};

const pt_options_nav_cache_hint = /** @type {(inputs: Options_Nav_Cache_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Traduções salvas`)
};

const it_options_nav_cache_hint = /** @type {(inputs: Options_Nav_Cache_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Traduzioni salvate`)
};

const ar_options_nav_cache_hint = /** @type {(inputs: Options_Nav_Cache_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`الترجمات المخزنة`)
};

/**
* | output |
* | --- |
* | "Stored translations" |
*
* @param {Options_Nav_Cache_HintInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const options_nav_cache_hint = /** @type {((inputs?: Options_Nav_Cache_HintInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Options_Nav_Cache_HintInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_options_nav_cache_hint(inputs)
	if (locale === "zh-TW") return zh_tw2_options_nav_cache_hint(inputs)
	if (locale === "en") return en_options_nav_cache_hint(inputs)
	if (locale === "ja") return ja_options_nav_cache_hint(inputs)
	if (locale === "ko") return ko_options_nav_cache_hint(inputs)
	if (locale === "fr") return fr_options_nav_cache_hint(inputs)
	if (locale === "de") return de_options_nav_cache_hint(inputs)
	if (locale === "es") return es_options_nav_cache_hint(inputs)
	if (locale === "ru") return ru_options_nav_cache_hint(inputs)
	if (locale === "pt") return pt_options_nav_cache_hint(inputs)
	if (locale === "it") return it_options_nav_cache_hint(inputs)
	return ar_options_nav_cache_hint(inputs)
});