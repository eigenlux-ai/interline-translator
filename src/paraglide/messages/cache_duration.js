/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_DurationInputs */

const zh_cache_duration = /** @type {(inputs: Cache_DurationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`缓存时长`)
};

const zh_tw2_cache_duration = /** @type {(inputs: Cache_DurationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`快取時長`)
};

const en_cache_duration = /** @type {(inputs: Cache_DurationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cache duration`)
};

const ja_cache_duration = /** @type {(inputs: Cache_DurationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`キャッシュ保持期間`)
};

const ko_cache_duration = /** @type {(inputs: Cache_DurationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`캐시 보관 기간`)
};

const fr_cache_duration = /** @type {(inputs: Cache_DurationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Durée du cache`)
};

const de_cache_duration = /** @type {(inputs: Cache_DurationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cache-Dauer`)
};

const es_cache_duration = /** @type {(inputs: Cache_DurationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Duración de la caché`)
};

const ru_cache_duration = /** @type {(inputs: Cache_DurationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Срок хранения кэша`)
};

const pt_cache_duration = /** @type {(inputs: Cache_DurationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Duração do cache`)
};

const it_cache_duration = /** @type {(inputs: Cache_DurationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Durata della cache`)
};

const ar_cache_duration = /** @type {(inputs: Cache_DurationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`مدة التخزين المؤقت`)
};

/**
* | output |
* | --- |
* | "Cache duration" |
*
* @param {Cache_DurationInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_duration = /** @type {((inputs?: Cache_DurationInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_DurationInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_duration(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_duration(inputs)
	if (locale === "en") return en_cache_duration(inputs)
	if (locale === "ja") return ja_cache_duration(inputs)
	if (locale === "ko") return ko_cache_duration(inputs)
	if (locale === "fr") return fr_cache_duration(inputs)
	if (locale === "de") return de_cache_duration(inputs)
	if (locale === "es") return es_cache_duration(inputs)
	if (locale === "ru") return ru_cache_duration(inputs)
	if (locale === "pt") return pt_cache_duration(inputs)
	if (locale === "it") return it_cache_duration(inputs)
	return ar_cache_duration(inputs)
});