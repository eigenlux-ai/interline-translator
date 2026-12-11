/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Video_Subtitles_Diagnostics_UnavailableInputs */

const zh_video_subtitles_diagnostics_unavailable = /** @type {(inputs: Video_Subtitles_Diagnostics_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`无法获取字幕诊断数据。`)
};

const zh_tw2_video_subtitles_diagnostics_unavailable = /** @type {(inputs: Video_Subtitles_Diagnostics_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`無法取得字幕診斷資料。`)
};

const en_video_subtitles_diagnostics_unavailable = /** @type {(inputs: Video_Subtitles_Diagnostics_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Subtitle diagnostics are unavailable.`)
};

const ja_video_subtitles_diagnostics_unavailable = /** @type {(inputs: Video_Subtitles_Diagnostics_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`字幕の診断データを取得できません。`)
};

const ko_video_subtitles_diagnostics_unavailable = /** @type {(inputs: Video_Subtitles_Diagnostics_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`자막 진단 데이터를 가져올 수 없습니다.`)
};

const fr_video_subtitles_diagnostics_unavailable = /** @type {(inputs: Video_Subtitles_Diagnostics_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Les données de diagnostic des sous-titres sont indisponibles.`)
};

const de_video_subtitles_diagnostics_unavailable = /** @type {(inputs: Video_Subtitles_Diagnostics_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Untertitel-Diagnosedaten sind nicht verfügbar.`)
};

const es_video_subtitles_diagnostics_unavailable = /** @type {(inputs: Video_Subtitles_Diagnostics_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Los datos de diagnóstico de los subtítulos no están disponibles.`)
};

const ru_video_subtitles_diagnostics_unavailable = /** @type {(inputs: Video_Subtitles_Diagnostics_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Данные диагностики субтитров недоступны.`)
};

const pt_video_subtitles_diagnostics_unavailable = /** @type {(inputs: Video_Subtitles_Diagnostics_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Os dados de diagnóstico das legendas não estão disponíveis.`)
};

const it_video_subtitles_diagnostics_unavailable = /** @type {(inputs: Video_Subtitles_Diagnostics_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`I dati di diagnostica dei sottotitoli non sono disponibili.`)
};

const ar_video_subtitles_diagnostics_unavailable = /** @type {(inputs: Video_Subtitles_Diagnostics_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`بيانات تشخيص الترجمة النصية غير متاحة.`)
};

/**
* | output |
* | --- |
* | "Subtitle diagnostics are unavailable." |
*
* @param {Video_Subtitles_Diagnostics_UnavailableInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const video_subtitles_diagnostics_unavailable = /** @type {((inputs?: Video_Subtitles_Diagnostics_UnavailableInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Video_Subtitles_Diagnostics_UnavailableInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_video_subtitles_diagnostics_unavailable(inputs)
	if (locale === "zh-TW") return zh_tw2_video_subtitles_diagnostics_unavailable(inputs)
	if (locale === "en") return en_video_subtitles_diagnostics_unavailable(inputs)
	if (locale === "ja") return ja_video_subtitles_diagnostics_unavailable(inputs)
	if (locale === "ko") return ko_video_subtitles_diagnostics_unavailable(inputs)
	if (locale === "fr") return fr_video_subtitles_diagnostics_unavailable(inputs)
	if (locale === "de") return de_video_subtitles_diagnostics_unavailable(inputs)
	if (locale === "es") return es_video_subtitles_diagnostics_unavailable(inputs)
	if (locale === "ru") return ru_video_subtitles_diagnostics_unavailable(inputs)
	if (locale === "pt") return pt_video_subtitles_diagnostics_unavailable(inputs)
	if (locale === "it") return it_video_subtitles_diagnostics_unavailable(inputs)
	return ar_video_subtitles_diagnostics_unavailable(inputs)
});