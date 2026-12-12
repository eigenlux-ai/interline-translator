/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Video_Subtitles_Engine_Unavailable_ShortInputs */

const zh_video_subtitles_engine_unavailable_short = /** @type {(inputs: Video_Subtitles_Engine_Unavailable_ShortInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`引擎不可用`)
};

const zh_tw2_video_subtitles_engine_unavailable_short = /** @type {(inputs: Video_Subtitles_Engine_Unavailable_ShortInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`引擎無法使用`)
};

const en_video_subtitles_engine_unavailable_short = /** @type {(inputs: Video_Subtitles_Engine_Unavailable_ShortInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Unavailable engine`)
};

const ja_video_subtitles_engine_unavailable_short = /** @type {(inputs: Video_Subtitles_Engine_Unavailable_ShortInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`利用できないエンジン`)
};

const ko_video_subtitles_engine_unavailable_short = /** @type {(inputs: Video_Subtitles_Engine_Unavailable_ShortInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`사용할 수 없는 엔진`)
};

const fr_video_subtitles_engine_unavailable_short = /** @type {(inputs: Video_Subtitles_Engine_Unavailable_ShortInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Moteur indisponible`)
};

const de_video_subtitles_engine_unavailable_short = /** @type {(inputs: Video_Subtitles_Engine_Unavailable_ShortInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Engine nicht verfügbar`)
};

const es_video_subtitles_engine_unavailable_short = /** @type {(inputs: Video_Subtitles_Engine_Unavailable_ShortInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Motor no disponible`)
};

const ru_video_subtitles_engine_unavailable_short = /** @type {(inputs: Video_Subtitles_Engine_Unavailable_ShortInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Движок недоступен`)
};

const pt_video_subtitles_engine_unavailable_short = /** @type {(inputs: Video_Subtitles_Engine_Unavailable_ShortInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Motor indisponível`)
};

const it_video_subtitles_engine_unavailable_short = /** @type {(inputs: Video_Subtitles_Engine_Unavailable_ShortInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Motore non disponibile`)
};

const ar_video_subtitles_engine_unavailable_short = /** @type {(inputs: Video_Subtitles_Engine_Unavailable_ShortInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`محرّك غير متاح`)
};

/**
* | output |
* | --- |
* | "Unavailable engine" |
*
* @param {Video_Subtitles_Engine_Unavailable_ShortInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const video_subtitles_engine_unavailable_short = /** @type {((inputs?: Video_Subtitles_Engine_Unavailable_ShortInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Video_Subtitles_Engine_Unavailable_ShortInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_video_subtitles_engine_unavailable_short(inputs)
	if (locale === "zh-TW") return zh_tw2_video_subtitles_engine_unavailable_short(inputs)
	if (locale === "en") return en_video_subtitles_engine_unavailable_short(inputs)
	if (locale === "ja") return ja_video_subtitles_engine_unavailable_short(inputs)
	if (locale === "ko") return ko_video_subtitles_engine_unavailable_short(inputs)
	if (locale === "fr") return fr_video_subtitles_engine_unavailable_short(inputs)
	if (locale === "de") return de_video_subtitles_engine_unavailable_short(inputs)
	if (locale === "es") return es_video_subtitles_engine_unavailable_short(inputs)
	if (locale === "ru") return ru_video_subtitles_engine_unavailable_short(inputs)
	if (locale === "pt") return pt_video_subtitles_engine_unavailable_short(inputs)
	if (locale === "it") return it_video_subtitles_engine_unavailable_short(inputs)
	return ar_video_subtitles_engine_unavailable_short(inputs)
});