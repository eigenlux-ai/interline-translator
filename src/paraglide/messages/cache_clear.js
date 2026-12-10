/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_ClearInputs */

const zh_cache_clear = /** @type {(inputs: Cache_ClearInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`清除`)
};

const zh_tw2_cache_clear = /** @type {(inputs: Cache_ClearInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`清除`)
};

const en_cache_clear = /** @type {(inputs: Cache_ClearInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Clear`)
};

const ja_cache_clear = /** @type {(inputs: Cache_ClearInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`削除`)
};

const ko_cache_clear = /** @type {(inputs: Cache_ClearInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`삭제`)
};

const fr_cache_clear = /** @type {(inputs: Cache_ClearInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Effacer`)
};

const de_cache_clear = /** @type {(inputs: Cache_ClearInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Löschen`)
};

const es_cache_clear = /** @type {(inputs: Cache_ClearInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Borrar`)
};

const ru_cache_clear = /** @type {(inputs: Cache_ClearInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Очистить`)
};

const pt_cache_clear = /** @type {(inputs: Cache_ClearInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Limpar`)
};

const it_cache_clear = /** @type {(inputs: Cache_ClearInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cancella`)
};

const ar_cache_clear = /** @type {(inputs: Cache_ClearInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`مسح`)
};

/**
* | output |
* | --- |
* | "Clear" |
*
* @param {Cache_ClearInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_clear = /** @type {((inputs?: Cache_ClearInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_ClearInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_clear(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_clear(inputs)
	if (locale === "en") return en_cache_clear(inputs)
	if (locale === "ja") return ja_cache_clear(inputs)
	if (locale === "ko") return ko_cache_clear(inputs)
	if (locale === "fr") return fr_cache_clear(inputs)
	if (locale === "de") return de_cache_clear(inputs)
	if (locale === "es") return es_cache_clear(inputs)
	if (locale === "ru") return ru_cache_clear(inputs)
	if (locale === "pt") return pt_cache_clear(inputs)
	if (locale === "it") return it_cache_clear(inputs)
	return ar_cache_clear(inputs)
});