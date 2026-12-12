/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Video_Subtitles_Save_SettingsInputs */

const zh_video_subtitles_save_settings = /** @type {(inputs: Video_Subtitles_Save_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`保存字幕设置`)
};

const zh_tw2_video_subtitles_save_settings = /** @type {(inputs: Video_Subtitles_Save_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`儲存字幕設定`)
};

const en_video_subtitles_save_settings = /** @type {(inputs: Video_Subtitles_Save_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Save subtitle settings`)
};

const ja_video_subtitles_save_settings = /** @type {(inputs: Video_Subtitles_Save_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`字幕設定を保存`)
};

const ko_video_subtitles_save_settings = /** @type {(inputs: Video_Subtitles_Save_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`자막 설정 저장`)
};

const fr_video_subtitles_save_settings = /** @type {(inputs: Video_Subtitles_Save_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Enregistrer les réglages des sous-titres`)
};

const de_video_subtitles_save_settings = /** @type {(inputs: Video_Subtitles_Save_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Untertiteleinstellungen speichern`)
};

const es_video_subtitles_save_settings = /** @type {(inputs: Video_Subtitles_Save_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Guardar los ajustes de subtítulos`)
};

const ru_video_subtitles_save_settings = /** @type {(inputs: Video_Subtitles_Save_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Сохранить настройки субтитров`)
};

const pt_video_subtitles_save_settings = /** @type {(inputs: Video_Subtitles_Save_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Salvar as configurações de legendas`)
};

const it_video_subtitles_save_settings = /** @type {(inputs: Video_Subtitles_Save_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Salva le impostazioni dei sottotitoli`)
};

const ar_video_subtitles_save_settings = /** @type {(inputs: Video_Subtitles_Save_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`حفظ إعدادات الترجمة النصية`)
};

/**
* | output |
* | --- |
* | "Save subtitle settings" |
*
* @param {Video_Subtitles_Save_SettingsInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const video_subtitles_save_settings = /** @type {((inputs?: Video_Subtitles_Save_SettingsInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Video_Subtitles_Save_SettingsInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_video_subtitles_save_settings(inputs)
	if (locale === "zh-TW") return zh_tw2_video_subtitles_save_settings(inputs)
	if (locale === "en") return en_video_subtitles_save_settings(inputs)
	if (locale === "ja") return ja_video_subtitles_save_settings(inputs)
	if (locale === "ko") return ko_video_subtitles_save_settings(inputs)
	if (locale === "fr") return fr_video_subtitles_save_settings(inputs)
	if (locale === "de") return de_video_subtitles_save_settings(inputs)
	if (locale === "es") return es_video_subtitles_save_settings(inputs)
	if (locale === "ru") return ru_video_subtitles_save_settings(inputs)
	if (locale === "pt") return pt_video_subtitles_save_settings(inputs)
	if (locale === "it") return it_video_subtitles_save_settings(inputs)
	return ar_video_subtitles_save_settings(inputs)
});