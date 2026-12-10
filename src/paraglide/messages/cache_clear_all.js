/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_Clear_AllInputs */

const zh_cache_clear_all = /** @type {(inputs: Cache_Clear_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`清除全部缓存`)
};

const zh_tw2_cache_clear_all = /** @type {(inputs: Cache_Clear_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`清除全部快取`)
};

const en_cache_clear_all = /** @type {(inputs: Cache_Clear_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Clear all`)
};

const ja_cache_clear_all = /** @type {(inputs: Cache_Clear_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`すべてのキャッシュを削除`)
};

const ko_cache_clear_all = /** @type {(inputs: Cache_Clear_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`모든 캐시 삭제`)
};

const fr_cache_clear_all = /** @type {(inputs: Cache_Clear_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tout effacer`)
};

const de_cache_clear_all = /** @type {(inputs: Cache_Clear_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Gesamten Cache löschen`)
};

const es_cache_clear_all = /** @type {(inputs: Cache_Clear_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Borrar toda la caché`)
};

const ru_cache_clear_all = /** @type {(inputs: Cache_Clear_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Очистить весь кэш`)
};

const pt_cache_clear_all = /** @type {(inputs: Cache_Clear_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Limpar todo o cache`)
};

const it_cache_clear_all = /** @type {(inputs: Cache_Clear_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cancella tutta la cache`)
};

const ar_cache_clear_all = /** @type {(inputs: Cache_Clear_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`مسح الكل`)
};

/**
* | output |
* | --- |
* | "Clear all" |
*
* @param {Cache_Clear_AllInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_clear_all = /** @type {((inputs?: Cache_Clear_AllInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_Clear_AllInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_clear_all(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_clear_all(inputs)
	if (locale === "en") return en_cache_clear_all(inputs)
	if (locale === "ja") return ja_cache_clear_all(inputs)
	if (locale === "ko") return ko_cache_clear_all(inputs)
	if (locale === "fr") return fr_cache_clear_all(inputs)
	if (locale === "de") return de_cache_clear_all(inputs)
	if (locale === "es") return es_cache_clear_all(inputs)
	if (locale === "ru") return ru_cache_clear_all(inputs)
	if (locale === "pt") return pt_cache_clear_all(inputs)
	if (locale === "it") return it_cache_clear_all(inputs)
	return ar_cache_clear_all(inputs)
});