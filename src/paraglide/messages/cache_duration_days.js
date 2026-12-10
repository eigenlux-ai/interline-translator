/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{ days: NonNullable<unknown> }} Cache_Duration_DaysInputs */

const zh_cache_duration_days = /** @type {(inputs: Cache_Duration_DaysInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.days} 天`)
};

const zh_tw2_cache_duration_days = /** @type {(inputs: Cache_Duration_DaysInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.days} 天`)
};

const en_cache_duration_days = /** @type {(inputs: Cache_Duration_DaysInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.days} days`)
};

const ja_cache_duration_days = /** @type {(inputs: Cache_Duration_DaysInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.days} 日`)
};

const ko_cache_duration_days = /** @type {(inputs: Cache_Duration_DaysInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.days}일`)
};

const fr_cache_duration_days = /** @type {(inputs: Cache_Duration_DaysInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.days} jours`)
};

const de_cache_duration_days = /** @type {(inputs: Cache_Duration_DaysInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.days} Tage`)
};

const es_cache_duration_days = /** @type {(inputs: Cache_Duration_DaysInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.days} días`)
};

const ru_cache_duration_days = /** @type {(inputs: Cache_Duration_DaysInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.days} дн.`)
};

const pt_cache_duration_days = /** @type {(inputs: Cache_Duration_DaysInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.days} dias`)
};

const it_cache_duration_days = /** @type {(inputs: Cache_Duration_DaysInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.days} giorni`)
};

const ar_cache_duration_days = /** @type {(inputs: Cache_Duration_DaysInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.days} يومًا`)
};

/**
* | output |
* | --- |
* | "{days} days" |
*
* @param {Cache_Duration_DaysInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_duration_days = /** @type {((inputs: Cache_Duration_DaysInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_Duration_DaysInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_duration_days(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_duration_days(inputs)
	if (locale === "en") return en_cache_duration_days(inputs)
	if (locale === "ja") return ja_cache_duration_days(inputs)
	if (locale === "ko") return ko_cache_duration_days(inputs)
	if (locale === "fr") return fr_cache_duration_days(inputs)
	if (locale === "de") return de_cache_duration_days(inputs)
	if (locale === "es") return es_cache_duration_days(inputs)
	if (locale === "ru") return ru_cache_duration_days(inputs)
	if (locale === "pt") return pt_cache_duration_days(inputs)
	if (locale === "it") return it_cache_duration_days(inputs)
	return ar_cache_duration_days(inputs)
});