/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_TitleInputs */

const zh_cache_title = /** @type {(inputs: Cache_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`翻译缓存`)
};

const zh_tw2_cache_title = /** @type {(inputs: Cache_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`翻譯快取`)
};

const en_cache_title = /** @type {(inputs: Cache_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Translation cache`)
};

const ja_cache_title = /** @type {(inputs: Cache_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`翻訳キャッシュ`)
};

const ko_cache_title = /** @type {(inputs: Cache_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`번역 캐시`)
};

const fr_cache_title = /** @type {(inputs: Cache_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cache de traduction`)
};

const de_cache_title = /** @type {(inputs: Cache_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Übersetzungs-Cache`)
};

const es_cache_title = /** @type {(inputs: Cache_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Caché de traducción`)
};

const ru_cache_title = /** @type {(inputs: Cache_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Кэш переводов`)
};

const pt_cache_title = /** @type {(inputs: Cache_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cache de tradução`)
};

const it_cache_title = /** @type {(inputs: Cache_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cache delle traduzioni`)
};

const ar_cache_title = /** @type {(inputs: Cache_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`التخزين المؤقت للترجمة`)
};

/**
* | output |
* | --- |
* | "Translation cache" |
*
* @param {Cache_TitleInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_title = /** @type {((inputs?: Cache_TitleInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_TitleInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_title(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_title(inputs)
	if (locale === "en") return en_cache_title(inputs)
	if (locale === "ja") return ja_cache_title(inputs)
	if (locale === "ko") return ko_cache_title(inputs)
	if (locale === "fr") return fr_cache_title(inputs)
	if (locale === "de") return de_cache_title(inputs)
	if (locale === "es") return es_cache_title(inputs)
	if (locale === "ru") return ru_cache_title(inputs)
	if (locale === "pt") return pt_cache_title(inputs)
	if (locale === "it") return it_cache_title(inputs)
	return ar_cache_title(inputs)
});