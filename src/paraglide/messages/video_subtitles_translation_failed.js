/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Video_Subtitles_Translation_FailedInputs */

const zh_video_subtitles_translation_failed = /** @type {(inputs: Video_Subtitles_Translation_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`字幕翻译失败，可在字幕设置中重试。`)
};

const zh_tw2_video_subtitles_translation_failed = /** @type {(inputs: Video_Subtitles_Translation_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`字幕翻譯失敗，請在字幕設定中重試。`)
};

const en_video_subtitles_translation_failed = /** @type {(inputs: Video_Subtitles_Translation_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Subtitle translation failed. Retry from subtitle settings.`)
};

const ja_video_subtitles_translation_failed = /** @type {(inputs: Video_Subtitles_Translation_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`字幕を翻訳できませんでした。字幕設定から再試行してください。`)
};

const ko_video_subtitles_translation_failed = /** @type {(inputs: Video_Subtitles_Translation_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`자막을 번역하지 못했습니다. 자막 설정에서 다시 시도하세요.`)
};

const fr_video_subtitles_translation_failed = /** @type {(inputs: Video_Subtitles_Translation_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Impossible de traduire les sous-titres. Réessayez depuis les réglages des sous-titres.`)
};

const de_video_subtitles_translation_failed = /** @type {(inputs: Video_Subtitles_Translation_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Die Untertitel konnten nicht übersetzt werden. Versuchen Sie es in den Untertiteleinstellungen erneut.`)
};

const es_video_subtitles_translation_failed = /** @type {(inputs: Video_Subtitles_Translation_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No se pudieron traducir los subtítulos. Vuelve a intentarlo desde los ajustes de subtítulos.`)
};

const ru_video_subtitles_translation_failed = /** @type {(inputs: Video_Subtitles_Translation_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Не удалось перевести субтитры. Повторите попытку в настройках субтитров.`)
};

const pt_video_subtitles_translation_failed = /** @type {(inputs: Video_Subtitles_Translation_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Não foi possível traduzir as legendas. Tente novamente nas configurações de legendas.`)
};

const it_video_subtitles_translation_failed = /** @type {(inputs: Video_Subtitles_Translation_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Impossibile tradurre i sottotitoli. Riprova dalle impostazioni dei sottotitoli.`)
};

const ar_video_subtitles_translation_failed = /** @type {(inputs: Video_Subtitles_Translation_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`تعذّرت ترجمة النص. أعد المحاولة من إعدادات ترجمة الفيديو.`)
};

/**
* | output |
* | --- |
* | "Subtitle translation failed. Retry from subtitle settings." |
*
* @param {Video_Subtitles_Translation_FailedInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const video_subtitles_translation_failed = /** @type {((inputs?: Video_Subtitles_Translation_FailedInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Video_Subtitles_Translation_FailedInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_video_subtitles_translation_failed(inputs)
	if (locale === "zh-TW") return zh_tw2_video_subtitles_translation_failed(inputs)
	if (locale === "en") return en_video_subtitles_translation_failed(inputs)
	if (locale === "ja") return ja_video_subtitles_translation_failed(inputs)
	if (locale === "ko") return ko_video_subtitles_translation_failed(inputs)
	if (locale === "fr") return fr_video_subtitles_translation_failed(inputs)
	if (locale === "de") return de_video_subtitles_translation_failed(inputs)
	if (locale === "es") return es_video_subtitles_translation_failed(inputs)
	if (locale === "ru") return ru_video_subtitles_translation_failed(inputs)
	if (locale === "pt") return pt_video_subtitles_translation_failed(inputs)
	if (locale === "it") return it_video_subtitles_translation_failed(inputs)
	return ar_video_subtitles_translation_failed(inputs)
});