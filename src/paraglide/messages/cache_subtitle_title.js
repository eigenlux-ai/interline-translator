/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_Subtitle_TitleInputs */

const zh_cache_subtitle_title = /** @type {(inputs: Cache_Subtitle_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`视频字幕`)
};

const zh_tw2_cache_subtitle_title = /** @type {(inputs: Cache_Subtitle_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`影片字幕`)
};

const en_cache_subtitle_title = /** @type {(inputs: Cache_Subtitle_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Video subtitles`)
};

const ja_cache_subtitle_title = /** @type {(inputs: Cache_Subtitle_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`動画字幕`)
};

const ko_cache_subtitle_title = /** @type {(inputs: Cache_Subtitle_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`동영상 자막`)
};

const fr_cache_subtitle_title = /** @type {(inputs: Cache_Subtitle_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sous-titres vidéo`)
};

const de_cache_subtitle_title = /** @type {(inputs: Cache_Subtitle_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Videountertitel`)
};

const es_cache_subtitle_title = /** @type {(inputs: Cache_Subtitle_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Subtítulos de vídeo`)
};

const ru_cache_subtitle_title = /** @type {(inputs: Cache_Subtitle_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Субтитры видео`)
};

const pt_cache_subtitle_title = /** @type {(inputs: Cache_Subtitle_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Legendas de vídeo`)
};

const it_cache_subtitle_title = /** @type {(inputs: Cache_Subtitle_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sottotitoli video`)
};

const ar_cache_subtitle_title = /** @type {(inputs: Cache_Subtitle_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`ترجمة الفيديو`)
};

/**
* | output |
* | --- |
* | "Video subtitles" |
*
* @param {Cache_Subtitle_TitleInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_subtitle_title = /** @type {((inputs?: Cache_Subtitle_TitleInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_Subtitle_TitleInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_subtitle_title(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_subtitle_title(inputs)
	if (locale === "en") return en_cache_subtitle_title(inputs)
	if (locale === "ja") return ja_cache_subtitle_title(inputs)
	if (locale === "ko") return ko_cache_subtitle_title(inputs)
	if (locale === "fr") return fr_cache_subtitle_title(inputs)
	if (locale === "de") return de_cache_subtitle_title(inputs)
	if (locale === "es") return es_cache_subtitle_title(inputs)
	if (locale === "ru") return ru_cache_subtitle_title(inputs)
	if (locale === "pt") return pt_cache_subtitle_title(inputs)
	if (locale === "it") return it_cache_subtitle_title(inputs)
	return ar_cache_subtitle_title(inputs)
});