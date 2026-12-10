/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Options_Nav_CacheInputs */

const zh_options_nav_cache = /** @type {(inputs: Options_Nav_CacheInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`缓存`)
};

const zh_tw2_options_nav_cache = /** @type {(inputs: Options_Nav_CacheInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`快取`)
};

const en_options_nav_cache = /** @type {(inputs: Options_Nav_CacheInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cache`)
};

const ja_options_nav_cache = /** @type {(inputs: Options_Nav_CacheInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`キャッシュ`)
};

const ko_options_nav_cache = /** @type {(inputs: Options_Nav_CacheInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`캐시`)
};

const fr_options_nav_cache = /** @type {(inputs: Options_Nav_CacheInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cache`)
};

const de_options_nav_cache = /** @type {(inputs: Options_Nav_CacheInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cache`)
};

const es_options_nav_cache = /** @type {(inputs: Options_Nav_CacheInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Caché`)
};

const ru_options_nav_cache = /** @type {(inputs: Options_Nav_CacheInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Кэш`)
};

const pt_options_nav_cache = /** @type {(inputs: Options_Nav_CacheInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cache`)
};

const it_options_nav_cache = /** @type {(inputs: Options_Nav_CacheInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cache`)
};

const ar_options_nav_cache = /** @type {(inputs: Options_Nav_CacheInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`التخزين المؤقت`)
};

/**
* | output |
* | --- |
* | "Cache" |
*
* @param {Options_Nav_CacheInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const options_nav_cache = /** @type {((inputs?: Options_Nav_CacheInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Options_Nav_CacheInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_options_nav_cache(inputs)
	if (locale === "zh-TW") return zh_tw2_options_nav_cache(inputs)
	if (locale === "en") return en_options_nav_cache(inputs)
	if (locale === "ja") return ja_options_nav_cache(inputs)
	if (locale === "ko") return ko_options_nav_cache(inputs)
	if (locale === "fr") return fr_options_nav_cache(inputs)
	if (locale === "de") return de_options_nav_cache(inputs)
	if (locale === "es") return es_options_nav_cache(inputs)
	if (locale === "ru") return ru_options_nav_cache(inputs)
	if (locale === "pt") return pt_options_nav_cache(inputs)
	if (locale === "it") return it_options_nav_cache(inputs)
	return ar_options_nav_cache(inputs)
});