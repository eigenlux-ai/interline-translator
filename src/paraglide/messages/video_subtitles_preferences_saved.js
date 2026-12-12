/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Video_Subtitles_Preferences_SavedInputs */

const zh_video_subtitles_preferences_saved = /** @type {(inputs: Video_Subtitles_Preferences_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`已保存`)
};

const zh_tw2_video_subtitles_preferences_saved = /** @type {(inputs: Video_Subtitles_Preferences_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`已儲存`)
};

const en_video_subtitles_preferences_saved = /** @type {(inputs: Video_Subtitles_Preferences_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Saved`)
};

const ja_video_subtitles_preferences_saved = /** @type {(inputs: Video_Subtitles_Preferences_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`保存しました`)
};

const ko_video_subtitles_preferences_saved = /** @type {(inputs: Video_Subtitles_Preferences_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`저장됨`)
};

const fr_video_subtitles_preferences_saved = /** @type {(inputs: Video_Subtitles_Preferences_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Enregistré`)
};

const de_video_subtitles_preferences_saved = /** @type {(inputs: Video_Subtitles_Preferences_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Gespeichert`)
};

const es_video_subtitles_preferences_saved = /** @type {(inputs: Video_Subtitles_Preferences_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Guardado`)
};

const ru_video_subtitles_preferences_saved = /** @type {(inputs: Video_Subtitles_Preferences_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Сохранено`)
};

const pt_video_subtitles_preferences_saved = /** @type {(inputs: Video_Subtitles_Preferences_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Salvo`)
};

const it_video_subtitles_preferences_saved = /** @type {(inputs: Video_Subtitles_Preferences_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Salvato`)
};

const ar_video_subtitles_preferences_saved = /** @type {(inputs: Video_Subtitles_Preferences_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`تم الحفظ`)
};

/**
* | output |
* | --- |
* | "Saved" |
*
* @param {Video_Subtitles_Preferences_SavedInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const video_subtitles_preferences_saved = /** @type {((inputs?: Video_Subtitles_Preferences_SavedInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Video_Subtitles_Preferences_SavedInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_video_subtitles_preferences_saved(inputs)
	if (locale === "zh-TW") return zh_tw2_video_subtitles_preferences_saved(inputs)
	if (locale === "en") return en_video_subtitles_preferences_saved(inputs)
	if (locale === "ja") return ja_video_subtitles_preferences_saved(inputs)
	if (locale === "ko") return ko_video_subtitles_preferences_saved(inputs)
	if (locale === "fr") return fr_video_subtitles_preferences_saved(inputs)
	if (locale === "de") return de_video_subtitles_preferences_saved(inputs)
	if (locale === "es") return es_video_subtitles_preferences_saved(inputs)
	if (locale === "ru") return ru_video_subtitles_preferences_saved(inputs)
	if (locale === "pt") return pt_video_subtitles_preferences_saved(inputs)
	if (locale === "it") return it_video_subtitles_preferences_saved(inputs)
	return ar_video_subtitles_preferences_saved(inputs)
});