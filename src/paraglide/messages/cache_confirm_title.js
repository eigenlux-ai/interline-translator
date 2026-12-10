/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_Confirm_TitleInputs */

const zh_cache_confirm_title = /** @type {(inputs: Cache_Confirm_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`保存缓存设置`)
};

const zh_tw2_cache_confirm_title = /** @type {(inputs: Cache_Confirm_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`儲存快取設定`)
};

const en_cache_confirm_title = /** @type {(inputs: Cache_Confirm_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Save cache settings`)
};

const ja_cache_confirm_title = /** @type {(inputs: Cache_Confirm_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`キャッシュ設定を保存`)
};

const ko_cache_confirm_title = /** @type {(inputs: Cache_Confirm_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`캐시 설정 저장`)
};

const fr_cache_confirm_title = /** @type {(inputs: Cache_Confirm_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Enregistrer les paramètres du cache`)
};

const de_cache_confirm_title = /** @type {(inputs: Cache_Confirm_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cache-Einstellungen speichern`)
};

const es_cache_confirm_title = /** @type {(inputs: Cache_Confirm_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Guardar ajustes de caché`)
};

const ru_cache_confirm_title = /** @type {(inputs: Cache_Confirm_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Сохранить настройки кэша`)
};

const pt_cache_confirm_title = /** @type {(inputs: Cache_Confirm_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Guardar definições do cache`)
};

const it_cache_confirm_title = /** @type {(inputs: Cache_Confirm_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Salva impostazioni della cache`)
};

const ar_cache_confirm_title = /** @type {(inputs: Cache_Confirm_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`حفظ إعدادات التخزين المؤقت`)
};

/**
* | output |
* | --- |
* | "Save cache settings" |
*
* @param {Cache_Confirm_TitleInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_confirm_title = /** @type {((inputs?: Cache_Confirm_TitleInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_Confirm_TitleInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_confirm_title(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_confirm_title(inputs)
	if (locale === "en") return en_cache_confirm_title(inputs)
	if (locale === "ja") return ja_cache_confirm_title(inputs)
	if (locale === "ko") return ko_cache_confirm_title(inputs)
	if (locale === "fr") return fr_cache_confirm_title(inputs)
	if (locale === "de") return de_cache_confirm_title(inputs)
	if (locale === "es") return es_cache_confirm_title(inputs)
	if (locale === "ru") return ru_cache_confirm_title(inputs)
	if (locale === "pt") return pt_cache_confirm_title(inputs)
	if (locale === "it") return it_cache_confirm_title(inputs)
	return ar_cache_confirm_title(inputs)
});