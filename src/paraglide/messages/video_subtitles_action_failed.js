/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{ action: NonNullable<unknown>, error: NonNullable<unknown> }} Video_Subtitles_Action_FailedInputs */

const zh_video_subtitles_action_failed = /** @type {(inputs: Video_Subtitles_Action_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`无法完成“${i?.action}”：${i?.error}`)
};

const zh_tw2_video_subtitles_action_failed = /** @type {(inputs: Video_Subtitles_Action_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`無法完成「${i?.action}」：${i?.error}`)
};

const en_video_subtitles_action_failed = /** @type {(inputs: Video_Subtitles_Action_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Couldn’t complete “${i?.action}”: ${i?.error}`)
};

const ja_video_subtitles_action_failed = /** @type {(inputs: Video_Subtitles_Action_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`「${i?.action}」に失敗しました：${i?.error}`)
};

const ko_video_subtitles_action_failed = /** @type {(inputs: Video_Subtitles_Action_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`‘${i?.action}’ 작업에 실패했습니다: ${i?.error}`)
};

const fr_video_subtitles_action_failed = /** @type {(inputs: Video_Subtitles_Action_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Échec de l’opération « ${i?.action} » : ${i?.error}`)
};

const de_video_subtitles_action_failed = /** @type {(inputs: Video_Subtitles_Action_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`„${i?.action}“ fehlgeschlagen: ${i?.error}`)
};

const es_video_subtitles_action_failed = /** @type {(inputs: Video_Subtitles_Action_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`No se pudo completar «${i?.action}»: ${i?.error}`)
};

const ru_video_subtitles_action_failed = /** @type {(inputs: Video_Subtitles_Action_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Не удалось выполнить действие «${i?.action}»: ${i?.error}`)
};

const pt_video_subtitles_action_failed = /** @type {(inputs: Video_Subtitles_Action_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Não foi possível concluir “${i?.action}”: ${i?.error}`)
};

const it_video_subtitles_action_failed = /** @type {(inputs: Video_Subtitles_Action_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Impossibile completare «${i?.action}»: ${i?.error}`)
};

const ar_video_subtitles_action_failed = /** @type {(inputs: Video_Subtitles_Action_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`تعذّر إكمال «${i?.action}»: ${i?.error}`)
};

/**
* | output |
* | --- |
* | "Couldn’t complete “{action}”: {error}" |
*
* @param {Video_Subtitles_Action_FailedInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const video_subtitles_action_failed = /** @type {((inputs: Video_Subtitles_Action_FailedInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Video_Subtitles_Action_FailedInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_video_subtitles_action_failed(inputs)
	if (locale === "zh-TW") return zh_tw2_video_subtitles_action_failed(inputs)
	if (locale === "en") return en_video_subtitles_action_failed(inputs)
	if (locale === "ja") return ja_video_subtitles_action_failed(inputs)
	if (locale === "ko") return ko_video_subtitles_action_failed(inputs)
	if (locale === "fr") return fr_video_subtitles_action_failed(inputs)
	if (locale === "de") return de_video_subtitles_action_failed(inputs)
	if (locale === "es") return es_video_subtitles_action_failed(inputs)
	if (locale === "ru") return ru_video_subtitles_action_failed(inputs)
	if (locale === "pt") return pt_video_subtitles_action_failed(inputs)
	if (locale === "it") return it_video_subtitles_action_failed(inputs)
	return ar_video_subtitles_action_failed(inputs)
});