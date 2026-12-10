/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_ClearedInputs */

const zh_cache_cleared = /** @type {(inputs: Cache_ClearedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`缓存已清除`)
};

const zh_tw2_cache_cleared = /** @type {(inputs: Cache_ClearedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`快取已清除`)
};

const en_cache_cleared = /** @type {(inputs: Cache_ClearedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cache cleared`)
};

const ja_cache_cleared = /** @type {(inputs: Cache_ClearedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`キャッシュを削除しました`)
};

const ko_cache_cleared = /** @type {(inputs: Cache_ClearedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`캐시를 삭제했습니다`)
};

const fr_cache_cleared = /** @type {(inputs: Cache_ClearedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cache effacé`)
};

const de_cache_cleared = /** @type {(inputs: Cache_ClearedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cache gelöscht`)
};

const es_cache_cleared = /** @type {(inputs: Cache_ClearedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Caché borrada`)
};

const ru_cache_cleared = /** @type {(inputs: Cache_ClearedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Кэш очищен`)
};

const pt_cache_cleared = /** @type {(inputs: Cache_ClearedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cache limpo`)
};

const it_cache_cleared = /** @type {(inputs: Cache_ClearedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cache cancellata`)
};

const ar_cache_cleared = /** @type {(inputs: Cache_ClearedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`تم مسح التخزين المؤقت`)
};

/**
* | output |
* | --- |
* | "Cache cleared" |
*
* @param {Cache_ClearedInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_cleared = /** @type {((inputs?: Cache_ClearedInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_ClearedInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_cleared(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_cleared(inputs)
	if (locale === "en") return en_cache_cleared(inputs)
	if (locale === "ja") return ja_cache_cleared(inputs)
	if (locale === "ko") return ko_cache_cleared(inputs)
	if (locale === "fr") return fr_cache_cleared(inputs)
	if (locale === "de") return de_cache_cleared(inputs)
	if (locale === "es") return es_cache_cleared(inputs)
	if (locale === "ru") return ru_cache_cleared(inputs)
	if (locale === "pt") return pt_cache_cleared(inputs)
	if (locale === "it") return it_cache_cleared(inputs)
	return ar_cache_cleared(inputs)
});