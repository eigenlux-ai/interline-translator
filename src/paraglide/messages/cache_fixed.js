/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_FixedInputs */

const zh_cache_fixed = /** @type {(inputs: Cache_FixedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`固定期限`)
};

const zh_tw2_cache_fixed = /** @type {(inputs: Cache_FixedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`固定期限`)
};

const en_cache_fixed = /** @type {(inputs: Cache_FixedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Fixed lifetime`)
};

const ja_cache_fixed = /** @type {(inputs: Cache_FixedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`固定期間`)
};

const ko_cache_fixed = /** @type {(inputs: Cache_FixedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`고정 기간`)
};

const fr_cache_fixed = /** @type {(inputs: Cache_FixedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Durée fixe`)
};

const de_cache_fixed = /** @type {(inputs: Cache_FixedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Feste Dauer`)
};

const es_cache_fixed = /** @type {(inputs: Cache_FixedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Duración fija`)
};

const ru_cache_fixed = /** @type {(inputs: Cache_FixedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Фиксированный срок`)
};

const pt_cache_fixed = /** @type {(inputs: Cache_FixedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Duração fixa`)
};

const it_cache_fixed = /** @type {(inputs: Cache_FixedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Durata fissa`)
};

const ar_cache_fixed = /** @type {(inputs: Cache_FixedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`مدة ثابتة`)
};

/**
* | output |
* | --- |
* | "Fixed lifetime" |
*
* @param {Cache_FixedInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_fixed = /** @type {((inputs?: Cache_FixedInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_FixedInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_fixed(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_fixed(inputs)
	if (locale === "en") return en_cache_fixed(inputs)
	if (locale === "ja") return ja_cache_fixed(inputs)
	if (locale === "ko") return ko_cache_fixed(inputs)
	if (locale === "fr") return fr_cache_fixed(inputs)
	if (locale === "de") return de_cache_fixed(inputs)
	if (locale === "es") return es_cache_fixed(inputs)
	if (locale === "ru") return ru_cache_fixed(inputs)
	if (locale === "pt") return pt_cache_fixed(inputs)
	if (locale === "it") return it_cache_fixed(inputs)
	return ar_cache_fixed(inputs)
});