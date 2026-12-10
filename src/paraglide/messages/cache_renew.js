/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_RenewInputs */

const zh_cache_renew = /** @type {(inputs: Cache_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`使用时续期`)
};

const zh_tw2_cache_renew = /** @type {(inputs: Cache_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`使用時續期`)
};

const en_cache_renew = /** @type {(inputs: Cache_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Renew on use`)
};

const ja_cache_renew = /** @type {(inputs: Cache_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`使用時に延長`)
};

const ko_cache_renew = /** @type {(inputs: Cache_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`사용 시 연장`)
};

const fr_cache_renew = /** @type {(inputs: Cache_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Prolonger à l’utilisation`)
};

const de_cache_renew = /** @type {(inputs: Cache_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Bei Nutzung verlängern`)
};

const es_cache_renew = /** @type {(inputs: Cache_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Renovar al usar`)
};

const ru_cache_renew = /** @type {(inputs: Cache_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Продлевать при использовании`)
};

const pt_cache_renew = /** @type {(inputs: Cache_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Renovar ao usar`)
};

const it_cache_renew = /** @type {(inputs: Cache_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Rinnova all’uso`)
};

const ar_cache_renew = /** @type {(inputs: Cache_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`التجديد عند الاستخدام`)
};

/**
* | output |
* | --- |
* | "Renew on use" |
*
* @param {Cache_RenewInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_renew = /** @type {((inputs?: Cache_RenewInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_RenewInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_renew(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_renew(inputs)
	if (locale === "en") return en_cache_renew(inputs)
	if (locale === "ja") return ja_cache_renew(inputs)
	if (locale === "ko") return ko_cache_renew(inputs)
	if (locale === "fr") return fr_cache_renew(inputs)
	if (locale === "de") return de_cache_renew(inputs)
	if (locale === "es") return es_cache_renew(inputs)
	if (locale === "ru") return ru_cache_renew(inputs)
	if (locale === "pt") return pt_cache_renew(inputs)
	if (locale === "it") return it_cache_renew(inputs)
	return ar_cache_renew(inputs)
});