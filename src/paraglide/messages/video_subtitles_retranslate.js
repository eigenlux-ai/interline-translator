/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Video_Subtitles_RetranslateInputs */

const zh_video_subtitles_retranslate = /** @type {(inputs: Video_Subtitles_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`重新翻译字幕`)
};

const zh_tw2_video_subtitles_retranslate = /** @type {(inputs: Video_Subtitles_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`重新翻譯字幕`)
};

const en_video_subtitles_retranslate = /** @type {(inputs: Video_Subtitles_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Re-translate subtitles`)
};

const ja_video_subtitles_retranslate = /** @type {(inputs: Video_Subtitles_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`字幕を再翻訳`)
};

const ko_video_subtitles_retranslate = /** @type {(inputs: Video_Subtitles_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`자막 다시 번역`)
};

const fr_video_subtitles_retranslate = /** @type {(inputs: Video_Subtitles_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Retraduire les sous-titres`)
};

const de_video_subtitles_retranslate = /** @type {(inputs: Video_Subtitles_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Untertitel neu übersetzen`)
};

const es_video_subtitles_retranslate = /** @type {(inputs: Video_Subtitles_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Volver a traducir los subtítulos`)
};

const ru_video_subtitles_retranslate = /** @type {(inputs: Video_Subtitles_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Перевести субтитры заново`)
};

const pt_video_subtitles_retranslate = /** @type {(inputs: Video_Subtitles_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Traduzir legendas novamente`)
};

const it_video_subtitles_retranslate = /** @type {(inputs: Video_Subtitles_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ritraduci i sottotitoli`)
};

const ar_video_subtitles_retranslate = /** @type {(inputs: Video_Subtitles_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`إعادة ترجمة الفيديو`)
};

/**
* | output |
* | --- |
* | "Re-translate subtitles" |
*
* @param {Video_Subtitles_RetranslateInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const video_subtitles_retranslate = /** @type {((inputs?: Video_Subtitles_RetranslateInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Video_Subtitles_RetranslateInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_video_subtitles_retranslate(inputs)
	if (locale === "zh-TW") return zh_tw2_video_subtitles_retranslate(inputs)
	if (locale === "en") return en_video_subtitles_retranslate(inputs)
	if (locale === "ja") return ja_video_subtitles_retranslate(inputs)
	if (locale === "ko") return ko_video_subtitles_retranslate(inputs)
	if (locale === "fr") return fr_video_subtitles_retranslate(inputs)
	if (locale === "de") return de_video_subtitles_retranslate(inputs)
	if (locale === "es") return es_video_subtitles_retranslate(inputs)
	if (locale === "ru") return ru_video_subtitles_retranslate(inputs)
	if (locale === "pt") return pt_video_subtitles_retranslate(inputs)
	if (locale === "it") return it_video_subtitles_retranslate(inputs)
	return ar_video_subtitles_retranslate(inputs)
});