/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_ExpiryInputs */

const zh_cache_expiry = /** @type {(inputs: Cache_ExpiryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`过期方式`)
};

const zh_tw2_cache_expiry = /** @type {(inputs: Cache_ExpiryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`過期方式`)
};

const en_cache_expiry = /** @type {(inputs: Cache_ExpiryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Expiry`)
};

const ja_cache_expiry = /** @type {(inputs: Cache_ExpiryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`有効期限の数え方`)
};

const ko_cache_expiry = /** @type {(inputs: Cache_ExpiryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`만료 방식`)
};

const fr_cache_expiry = /** @type {(inputs: Cache_ExpiryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Expiration`)
};

const de_cache_expiry = /** @type {(inputs: Cache_ExpiryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ablauf`)
};

const es_cache_expiry = /** @type {(inputs: Cache_ExpiryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Caducidad`)
};

const ru_cache_expiry = /** @type {(inputs: Cache_ExpiryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Истечение срока`)
};

const pt_cache_expiry = /** @type {(inputs: Cache_ExpiryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Expiração`)
};

const it_cache_expiry = /** @type {(inputs: Cache_ExpiryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Scadenza`)
};

const ar_cache_expiry = /** @type {(inputs: Cache_ExpiryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`طريقة انتهاء الصلاحية`)
};

/**
* | output |
* | --- |
* | "Expiry" |
*
* @param {Cache_ExpiryInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_expiry = /** @type {((inputs?: Cache_ExpiryInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_ExpiryInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_expiry(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_expiry(inputs)
	if (locale === "en") return en_cache_expiry(inputs)
	if (locale === "ja") return ja_cache_expiry(inputs)
	if (locale === "ko") return ko_cache_expiry(inputs)
	if (locale === "fr") return fr_cache_expiry(inputs)
	if (locale === "de") return de_cache_expiry(inputs)
	if (locale === "es") return es_cache_expiry(inputs)
	if (locale === "ru") return ru_cache_expiry(inputs)
	if (locale === "pt") return pt_cache_expiry(inputs)
	if (locale === "it") return it_cache_expiry(inputs)
	return ar_cache_expiry(inputs)
});