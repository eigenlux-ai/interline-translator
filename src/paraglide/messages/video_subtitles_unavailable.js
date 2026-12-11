/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Video_Subtitles_UnavailableInputs */

const zh_video_subtitles_unavailable = /** @type {(inputs: Video_Subtitles_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`所选引擎不可用，请在设置中选择已启用的引擎。`)
};

const zh_tw2_video_subtitles_unavailable = /** @type {(inputs: Video_Subtitles_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`所選引擎無法使用，請在設定中選擇已啟用的引擎。`)
};

const en_video_subtitles_unavailable = /** @type {(inputs: Video_Subtitles_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The selected engine is unavailable. Choose an enabled engine in settings.`)
};

const ja_video_subtitles_unavailable = /** @type {(inputs: Video_Subtitles_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`選択したエンジンは利用できません。設定で有効なエンジンを選んでください。`)
};

const ko_video_subtitles_unavailable = /** @type {(inputs: Video_Subtitles_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`선택한 엔진을 사용할 수 없습니다. 설정에서 활성화된 엔진을 선택하세요.`)
};

const fr_video_subtitles_unavailable = /** @type {(inputs: Video_Subtitles_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Le moteur sélectionné est indisponible. Choisissez un moteur activé dans les réglages.`)
};

const de_video_subtitles_unavailable = /** @type {(inputs: Video_Subtitles_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Die ausgewählte Engine ist nicht verfügbar. Wählen Sie in den Einstellungen eine aktivierte Engine aus.`)
};

const es_video_subtitles_unavailable = /** @type {(inputs: Video_Subtitles_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`El motor seleccionado no está disponible. Elige un motor activo en los ajustes.`)
};

const ru_video_subtitles_unavailable = /** @type {(inputs: Video_Subtitles_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Выбранный движок недоступен. Выберите включённый движок в настройках.`)
};

const pt_video_subtitles_unavailable = /** @type {(inputs: Video_Subtitles_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`O motor selecionado não está disponível. Escolha um motor ativo nas configurações.`)
};

const it_video_subtitles_unavailable = /** @type {(inputs: Video_Subtitles_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Il motore selezionato non è disponibile. Scegli un motore attivo nelle impostazioni.`)
};

const ar_video_subtitles_unavailable = /** @type {(inputs: Video_Subtitles_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`المحرّك المحدد غير متاح. اختر محرّكًا مفعّلًا في الإعدادات.`)
};

/**
* | output |
* | --- |
* | "The selected engine is unavailable. Choose an enabled engine in settings." |
*
* @param {Video_Subtitles_UnavailableInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const video_subtitles_unavailable = /** @type {((inputs?: Video_Subtitles_UnavailableInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Video_Subtitles_UnavailableInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_video_subtitles_unavailable(inputs)
	if (locale === "zh-TW") return zh_tw2_video_subtitles_unavailable(inputs)
	if (locale === "en") return en_video_subtitles_unavailable(inputs)
	if (locale === "ja") return ja_video_subtitles_unavailable(inputs)
	if (locale === "ko") return ko_video_subtitles_unavailable(inputs)
	if (locale === "fr") return fr_video_subtitles_unavailable(inputs)
	if (locale === "de") return de_video_subtitles_unavailable(inputs)
	if (locale === "es") return es_video_subtitles_unavailable(inputs)
	if (locale === "ru") return ru_video_subtitles_unavailable(inputs)
	if (locale === "pt") return pt_video_subtitles_unavailable(inputs)
	if (locale === "it") return it_video_subtitles_unavailable(inputs)
	return ar_video_subtitles_unavailable(inputs)
});