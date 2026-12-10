/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_SavedInputs */

const zh_cache_saved = /** @type {(inputs: Cache_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`缓存设置已保存`)
};

const zh_tw2_cache_saved = /** @type {(inputs: Cache_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`快取設定已儲存`)
};

const en_cache_saved = /** @type {(inputs: Cache_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cache settings saved`)
};

const ja_cache_saved = /** @type {(inputs: Cache_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`キャッシュ設定を保存しました`)
};

const ko_cache_saved = /** @type {(inputs: Cache_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`캐시 설정을 저장했습니다`)
};

const fr_cache_saved = /** @type {(inputs: Cache_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Paramètres du cache enregistrés`)
};

const de_cache_saved = /** @type {(inputs: Cache_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cache-Einstellungen gespeichert`)
};

const es_cache_saved = /** @type {(inputs: Cache_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ajustes de caché guardados`)
};

const ru_cache_saved = /** @type {(inputs: Cache_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Настройки кэша сохранены`)
};

const pt_cache_saved = /** @type {(inputs: Cache_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Definições do cache guardadas`)
};

const it_cache_saved = /** @type {(inputs: Cache_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Impostazioni della cache salvate`)
};

const ar_cache_saved = /** @type {(inputs: Cache_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`تم حفظ إعدادات التخزين المؤقت`)
};

/**
* | output |
* | --- |
* | "Cache settings saved" |
*
* @param {Cache_SavedInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_saved = /** @type {((inputs?: Cache_SavedInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_SavedInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_saved(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_saved(inputs)
	if (locale === "en") return en_cache_saved(inputs)
	if (locale === "ja") return ja_cache_saved(inputs)
	if (locale === "ko") return ko_cache_saved(inputs)
	if (locale === "fr") return fr_cache_saved(inputs)
	if (locale === "de") return de_cache_saved(inputs)
	if (locale === "es") return es_cache_saved(inputs)
	if (locale === "ru") return ru_cache_saved(inputs)
	if (locale === "pt") return pt_cache_saved(inputs)
	if (locale === "it") return it_cache_saved(inputs)
	return ar_cache_saved(inputs)
});