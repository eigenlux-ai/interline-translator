/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_EnabledInputs */

const zh_cache_enabled = /** @type {(inputs: Cache_EnabledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`启用翻译缓存`)
};

const zh_tw2_cache_enabled = /** @type {(inputs: Cache_EnabledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`啟用翻譯快取`)
};

const en_cache_enabled = /** @type {(inputs: Cache_EnabledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Enable translation cache`)
};

const ja_cache_enabled = /** @type {(inputs: Cache_EnabledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`翻訳キャッシュを有効にする`)
};

const ko_cache_enabled = /** @type {(inputs: Cache_EnabledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`번역 캐시 사용`)
};

const fr_cache_enabled = /** @type {(inputs: Cache_EnabledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Activer le cache de traduction`)
};

const de_cache_enabled = /** @type {(inputs: Cache_EnabledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Übersetzungs-Cache aktivieren`)
};

const es_cache_enabled = /** @type {(inputs: Cache_EnabledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Activar caché de traducción`)
};

const ru_cache_enabled = /** @type {(inputs: Cache_EnabledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Включить кэш переводов`)
};

const pt_cache_enabled = /** @type {(inputs: Cache_EnabledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ativar cache de tradução`)
};

const it_cache_enabled = /** @type {(inputs: Cache_EnabledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Attiva la cache delle traduzioni`)
};

const ar_cache_enabled = /** @type {(inputs: Cache_EnabledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`تفعيل التخزين المؤقت للترجمة`)
};

/**
* | output |
* | --- |
* | "Enable translation cache" |
*
* @param {Cache_EnabledInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_enabled = /** @type {((inputs?: Cache_EnabledInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_EnabledInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_enabled(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_enabled(inputs)
	if (locale === "en") return en_cache_enabled(inputs)
	if (locale === "ja") return ja_cache_enabled(inputs)
	if (locale === "ko") return ko_cache_enabled(inputs)
	if (locale === "fr") return fr_cache_enabled(inputs)
	if (locale === "de") return de_cache_enabled(inputs)
	if (locale === "es") return es_cache_enabled(inputs)
	if (locale === "ru") return ru_cache_enabled(inputs)
	if (locale === "pt") return pt_cache_enabled(inputs)
	if (locale === "it") return it_cache_enabled(inputs)
	return ar_cache_enabled(inputs)
});