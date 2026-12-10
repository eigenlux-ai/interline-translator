/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Video_Subtitles_Manage_CacheInputs */

const zh_video_subtitles_manage_cache = /** @type {(inputs: Video_Subtitles_Manage_CacheInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`缓存管理`)
};

const zh_tw2_video_subtitles_manage_cache = /** @type {(inputs: Video_Subtitles_Manage_CacheInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`快取管理`)
};

const en_video_subtitles_manage_cache = /** @type {(inputs: Video_Subtitles_Manage_CacheInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Manage cache`)
};

const ja_video_subtitles_manage_cache = /** @type {(inputs: Video_Subtitles_Manage_CacheInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`キャッシュ管理`)
};

const ko_video_subtitles_manage_cache = /** @type {(inputs: Video_Subtitles_Manage_CacheInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`캐시 관리`)
};

const fr_video_subtitles_manage_cache = /** @type {(inputs: Video_Subtitles_Manage_CacheInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Gérer le cache`)
};

const de_video_subtitles_manage_cache = /** @type {(inputs: Video_Subtitles_Manage_CacheInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cache verwalten`)
};

const es_video_subtitles_manage_cache = /** @type {(inputs: Video_Subtitles_Manage_CacheInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Gestionar caché`)
};

const ru_video_subtitles_manage_cache = /** @type {(inputs: Video_Subtitles_Manage_CacheInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Управление кэшем`)
};

const pt_video_subtitles_manage_cache = /** @type {(inputs: Video_Subtitles_Manage_CacheInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Gerir cache`)
};

const it_video_subtitles_manage_cache = /** @type {(inputs: Video_Subtitles_Manage_CacheInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Gestisci cache`)
};

const ar_video_subtitles_manage_cache = /** @type {(inputs: Video_Subtitles_Manage_CacheInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`إدارة التخزين المؤقت`)
};

/**
* | output |
* | --- |
* | "Manage cache" |
*
* @param {Video_Subtitles_Manage_CacheInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const video_subtitles_manage_cache = /** @type {((inputs?: Video_Subtitles_Manage_CacheInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Video_Subtitles_Manage_CacheInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_video_subtitles_manage_cache(inputs)
	if (locale === "zh-TW") return zh_tw2_video_subtitles_manage_cache(inputs)
	if (locale === "en") return en_video_subtitles_manage_cache(inputs)
	if (locale === "ja") return ja_video_subtitles_manage_cache(inputs)
	if (locale === "ko") return ko_video_subtitles_manage_cache(inputs)
	if (locale === "fr") return fr_video_subtitles_manage_cache(inputs)
	if (locale === "de") return de_video_subtitles_manage_cache(inputs)
	if (locale === "es") return es_video_subtitles_manage_cache(inputs)
	if (locale === "ru") return ru_video_subtitles_manage_cache(inputs)
	if (locale === "pt") return pt_video_subtitles_manage_cache(inputs)
	if (locale === "it") return it_video_subtitles_manage_cache(inputs)
	return ar_video_subtitles_manage_cache(inputs)
});