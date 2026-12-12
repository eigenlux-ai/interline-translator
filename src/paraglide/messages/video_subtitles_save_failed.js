/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Video_Subtitles_Save_FailedInputs */

const zh_video_subtitles_save_failed = /** @type {(inputs: Video_Subtitles_Save_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`未能保存此更改，请重试。`)
};

const zh_tw2_video_subtitles_save_failed = /** @type {(inputs: Video_Subtitles_Save_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`無法儲存這項變更，請再試一次。`)
};

const en_video_subtitles_save_failed = /** @type {(inputs: Video_Subtitles_Save_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Couldn’t save this change. Please try again.`)
};

const ja_video_subtitles_save_failed = /** @type {(inputs: Video_Subtitles_Save_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`変更を保存できませんでした。もう一度お試しください。`)
};

const ko_video_subtitles_save_failed = /** @type {(inputs: Video_Subtitles_Save_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`변경 사항을 저장하지 못했습니다. 다시 시도하세요.`)
};

const fr_video_subtitles_save_failed = /** @type {(inputs: Video_Subtitles_Save_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Impossible d’enregistrer cette modification. Réessayez.`)
};

const de_video_subtitles_save_failed = /** @type {(inputs: Video_Subtitles_Save_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Die Änderung konnte nicht gespeichert werden. Versuchen Sie es erneut.`)
};

const es_video_subtitles_save_failed = /** @type {(inputs: Video_Subtitles_Save_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No se pudo guardar el cambio. Vuelve a intentarlo.`)
};

const ru_video_subtitles_save_failed = /** @type {(inputs: Video_Subtitles_Save_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Не удалось сохранить изменение. Попробуйте ещё раз.`)
};

const pt_video_subtitles_save_failed = /** @type {(inputs: Video_Subtitles_Save_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Não foi possível salvar a alteração. Tente novamente.`)
};

const it_video_subtitles_save_failed = /** @type {(inputs: Video_Subtitles_Save_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Impossibile salvare la modifica. Riprova.`)
};

const ar_video_subtitles_save_failed = /** @type {(inputs: Video_Subtitles_Save_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`تعذّر حفظ التغيير. حاول مرة أخرى.`)
};

/**
* | output |
* | --- |
* | "Couldn’t save this change. Please try again." |
*
* @param {Video_Subtitles_Save_FailedInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const video_subtitles_save_failed = /** @type {((inputs?: Video_Subtitles_Save_FailedInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Video_Subtitles_Save_FailedInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_video_subtitles_save_failed(inputs)
	if (locale === "zh-TW") return zh_tw2_video_subtitles_save_failed(inputs)
	if (locale === "en") return en_video_subtitles_save_failed(inputs)
	if (locale === "ja") return ja_video_subtitles_save_failed(inputs)
	if (locale === "ko") return ko_video_subtitles_save_failed(inputs)
	if (locale === "fr") return fr_video_subtitles_save_failed(inputs)
	if (locale === "de") return de_video_subtitles_save_failed(inputs)
	if (locale === "es") return es_video_subtitles_save_failed(inputs)
	if (locale === "ru") return ru_video_subtitles_save_failed(inputs)
	if (locale === "pt") return pt_video_subtitles_save_failed(inputs)
	if (locale === "it") return it_video_subtitles_save_failed(inputs)
	return ar_video_subtitles_save_failed(inputs)
});