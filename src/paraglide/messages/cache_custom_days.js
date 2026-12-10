/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_Custom_DaysInputs */

const zh_cache_custom_days = /** @type {(inputs: Cache_Custom_DaysInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`天数`)
};

const zh_tw2_cache_custom_days = /** @type {(inputs: Cache_Custom_DaysInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`天數`)
};

const en_cache_custom_days = /** @type {(inputs: Cache_Custom_DaysInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Days`)
};

const ja_cache_custom_days = /** @type {(inputs: Cache_Custom_DaysInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`日数`)
};

const ko_cache_custom_days = /** @type {(inputs: Cache_Custom_DaysInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`일수`)
};

const fr_cache_custom_days = /** @type {(inputs: Cache_Custom_DaysInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nombre de jours`)
};

const de_cache_custom_days = /** @type {(inputs: Cache_Custom_DaysInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Anzahl Tage`)
};

const es_cache_custom_days = /** @type {(inputs: Cache_Custom_DaysInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Días`)
};

const ru_cache_custom_days = /** @type {(inputs: Cache_Custom_DaysInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Число дней`)
};

const pt_cache_custom_days = /** @type {(inputs: Cache_Custom_DaysInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Dias`)
};

const it_cache_custom_days = /** @type {(inputs: Cache_Custom_DaysInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Giorni`)
};

const ar_cache_custom_days = /** @type {(inputs: Cache_Custom_DaysInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`عدد الأيام`)
};

/**
* | output |
* | --- |
* | "Days" |
*
* @param {Cache_Custom_DaysInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_custom_days = /** @type {((inputs?: Cache_Custom_DaysInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_Custom_DaysInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_custom_days(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_custom_days(inputs)
	if (locale === "en") return en_cache_custom_days(inputs)
	if (locale === "ja") return ja_cache_custom_days(inputs)
	if (locale === "ko") return ko_cache_custom_days(inputs)
	if (locale === "fr") return fr_cache_custom_days(inputs)
	if (locale === "de") return de_cache_custom_days(inputs)
	if (locale === "es") return es_cache_custom_days(inputs)
	if (locale === "ru") return ru_cache_custom_days(inputs)
	if (locale === "pt") return pt_cache_custom_days(inputs)
	if (locale === "it") return it_cache_custom_days(inputs)
	return ar_cache_custom_days(inputs)
});