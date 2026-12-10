/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_Subtitle_DescInputs */

const zh_cache_subtitle_desc = /** @type {(inputs: Cache_Subtitle_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`视频字幕的翻译结果。`)
};

const zh_tw2_cache_subtitle_desc = /** @type {(inputs: Cache_Subtitle_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`影片字幕的翻譯結果。`)
};

const en_cache_subtitle_desc = /** @type {(inputs: Cache_Subtitle_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Translated video subtitles.`)
};

const ja_cache_subtitle_desc = /** @type {(inputs: Cache_Subtitle_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`動画字幕の翻訳結果。`)
};

const ko_cache_subtitle_desc = /** @type {(inputs: Cache_Subtitle_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`동영상 자막 번역 결과.`)
};

const fr_cache_subtitle_desc = /** @type {(inputs: Cache_Subtitle_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sous-titres vidéo traduits.`)
};

const de_cache_subtitle_desc = /** @type {(inputs: Cache_Subtitle_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Übersetzte Videountertitel.`)
};

const es_cache_subtitle_desc = /** @type {(inputs: Cache_Subtitle_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Subtítulos de vídeo traducidos.`)
};

const ru_cache_subtitle_desc = /** @type {(inputs: Cache_Subtitle_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Переведённые субтитры видео.`)
};

const pt_cache_subtitle_desc = /** @type {(inputs: Cache_Subtitle_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Legendas de vídeo traduzidas.`)
};

const it_cache_subtitle_desc = /** @type {(inputs: Cache_Subtitle_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sottotitoli video tradotti.`)
};

const ar_cache_subtitle_desc = /** @type {(inputs: Cache_Subtitle_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`نتائج ترجمة الفيديو.`)
};

/**
* | output |
* | --- |
* | "Translated video subtitles." |
*
* @param {Cache_Subtitle_DescInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_subtitle_desc = /** @type {((inputs?: Cache_Subtitle_DescInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_Subtitle_DescInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_subtitle_desc(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_subtitle_desc(inputs)
	if (locale === "en") return en_cache_subtitle_desc(inputs)
	if (locale === "ja") return ja_cache_subtitle_desc(inputs)
	if (locale === "ko") return ko_cache_subtitle_desc(inputs)
	if (locale === "fr") return fr_cache_subtitle_desc(inputs)
	if (locale === "de") return de_cache_subtitle_desc(inputs)
	if (locale === "es") return es_cache_subtitle_desc(inputs)
	if (locale === "ru") return ru_cache_subtitle_desc(inputs)
	if (locale === "pt") return pt_cache_subtitle_desc(inputs)
	if (locale === "it") return it_cache_subtitle_desc(inputs)
	return ar_cache_subtitle_desc(inputs)
});