/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Provider_In_Use_SubtitlesInputs */

const zh_provider_in_use_subtitles = /** @type {(inputs: Provider_In_Use_SubtitlesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`正在用于视频字幕，请先更换字幕引擎。`)
};

const zh_tw2_provider_in_use_subtitles = /** @type {(inputs: Provider_In_Use_SubtitlesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`正用於影片字幕，請先更換字幕引擎。`)
};

const en_provider_in_use_subtitles = /** @type {(inputs: Provider_In_Use_SubtitlesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`In use for video subtitles. Choose another subtitle engine first.`)
};

const ja_provider_in_use_subtitles = /** @type {(inputs: Provider_In_Use_SubtitlesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`動画字幕で使用中です。先に別の字幕エンジンを選んでください。`)
};

const ko_provider_in_use_subtitles = /** @type {(inputs: Provider_In_Use_SubtitlesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`동영상 자막에 사용 중입니다. 먼저 다른 자막 엔진을 선택하세요.`)
};

const fr_provider_in_use_subtitles = /** @type {(inputs: Provider_In_Use_SubtitlesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Utilisé pour les sous-titres vidéo. Choisissez d’abord un autre moteur de sous-titres.`)
};

const de_provider_in_use_subtitles = /** @type {(inputs: Provider_In_Use_SubtitlesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Wird für Videountertitel verwendet. Wähle zuerst eine andere Untertitel-Engine.`)
};

const es_provider_in_use_subtitles = /** @type {(inputs: Provider_In_Use_SubtitlesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`En uso para los subtítulos de vídeo. Elige primero otro motor de subtítulos.`)
};

const ru_provider_in_use_subtitles = /** @type {(inputs: Provider_In_Use_SubtitlesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Используется для субтитров видео. Сначала выберите другой движок для субтитров.`)
};

const pt_provider_in_use_subtitles = /** @type {(inputs: Provider_In_Use_SubtitlesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Em uso nas legendas de vídeo. Escolha outro mecanismo de legendas primeiro.`)
};

const it_provider_in_use_subtitles = /** @type {(inputs: Provider_In_Use_SubtitlesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`In uso per i sottotitoli video. Scegli prima un altro motore per i sottotitoli.`)
};

const ar_provider_in_use_subtitles = /** @type {(inputs: Provider_In_Use_SubtitlesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`مستخدم لترجمة الفيديو. اختر محرّك ترجمة آخر أولًا.`)
};

/**
* | output |
* | --- |
* | "In use for video subtitles. Choose another subtitle engine first." |
*
* @param {Provider_In_Use_SubtitlesInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const provider_in_use_subtitles = /** @type {((inputs?: Provider_In_Use_SubtitlesInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Provider_In_Use_SubtitlesInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_provider_in_use_subtitles(inputs)
	if (locale === "zh-TW") return zh_tw2_provider_in_use_subtitles(inputs)
	if (locale === "en") return en_provider_in_use_subtitles(inputs)
	if (locale === "ja") return ja_provider_in_use_subtitles(inputs)
	if (locale === "ko") return ko_provider_in_use_subtitles(inputs)
	if (locale === "fr") return fr_provider_in_use_subtitles(inputs)
	if (locale === "de") return de_provider_in_use_subtitles(inputs)
	if (locale === "es") return es_provider_in_use_subtitles(inputs)
	if (locale === "ru") return ru_provider_in_use_subtitles(inputs)
	if (locale === "pt") return pt_provider_in_use_subtitles(inputs)
	if (locale === "it") return it_provider_in_use_subtitles(inputs)
	return ar_provider_in_use_subtitles(inputs)
});