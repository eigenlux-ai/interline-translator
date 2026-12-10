/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_Duration_CustomInputs */

const zh_cache_duration_custom = /** @type {(inputs: Cache_Duration_CustomInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`自定义`)
};

const zh_tw2_cache_duration_custom = /** @type {(inputs: Cache_Duration_CustomInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`自訂`)
};

const en_cache_duration_custom = /** @type {(inputs: Cache_Duration_CustomInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Custom`)
};

const ja_cache_duration_custom = /** @type {(inputs: Cache_Duration_CustomInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`カスタム`)
};

const ko_cache_duration_custom = /** @type {(inputs: Cache_Duration_CustomInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`사용자 지정`)
};

const fr_cache_duration_custom = /** @type {(inputs: Cache_Duration_CustomInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Personnalisée`)
};

const de_cache_duration_custom = /** @type {(inputs: Cache_Duration_CustomInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Benutzerdefiniert`)
};

const es_cache_duration_custom = /** @type {(inputs: Cache_Duration_CustomInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Personalizada`)
};

const ru_cache_duration_custom = /** @type {(inputs: Cache_Duration_CustomInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Свой`)
};

const pt_cache_duration_custom = /** @type {(inputs: Cache_Duration_CustomInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Personalizado`)
};

const it_cache_duration_custom = /** @type {(inputs: Cache_Duration_CustomInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Personalizzata`)
};

const ar_cache_duration_custom = /** @type {(inputs: Cache_Duration_CustomInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`مخصص`)
};

/**
* | output |
* | --- |
* | "Custom" |
*
* @param {Cache_Duration_CustomInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_duration_custom = /** @type {((inputs?: Cache_Duration_CustomInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_Duration_CustomInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_duration_custom(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_duration_custom(inputs)
	if (locale === "en") return en_cache_duration_custom(inputs)
	if (locale === "ja") return ja_cache_duration_custom(inputs)
	if (locale === "ko") return ko_cache_duration_custom(inputs)
	if (locale === "fr") return fr_cache_duration_custom(inputs)
	if (locale === "de") return de_cache_duration_custom(inputs)
	if (locale === "es") return es_cache_duration_custom(inputs)
	if (locale === "ru") return ru_cache_duration_custom(inputs)
	if (locale === "pt") return pt_cache_duration_custom(inputs)
	if (locale === "it") return it_cache_duration_custom(inputs)
	return ar_cache_duration_custom(inputs)
});