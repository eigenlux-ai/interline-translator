/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Input_Restore_FailedInputs */

const zh_input_restore_failed = /** @type {(inputs: Input_Restore_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`未能还原原文，请检查输入框中的内容。`)
};

const zh_tw2_input_restore_failed = /** @type {(inputs: Input_Restore_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`未能還原原文，請檢查輸入框中的內容。`)
};

const en_input_restore_failed = /** @type {(inputs: Input_Restore_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Couldn’t restore the original. Please check your text.`)
};

const ja_input_restore_failed = /** @type {(inputs: Input_Restore_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`原文に戻せませんでした。入力内容をご確認ください。`)
};

const ko_input_restore_failed = /** @type {(inputs: Input_Restore_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`원문을 복원하지 못했습니다. 입력한 내용을 확인해 주세요.`)
};

const fr_input_restore_failed = /** @type {(inputs: Input_Restore_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Impossible de rétablir l’original. Vérifiez votre texte.`)
};

const de_input_restore_failed = /** @type {(inputs: Input_Restore_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Original konnte nicht wiederhergestellt werden. Bitte prüfen Sie Ihren Text.`)
};

const es_input_restore_failed = /** @type {(inputs: Input_Restore_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No se pudo restaurar el original: revisa tu texto`)
};

const ru_input_restore_failed = /** @type {(inputs: Input_Restore_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Не удалось вернуть оригинал — проверьте текст`)
};

const pt_input_restore_failed = /** @type {(inputs: Input_Restore_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Não foi possível restaurar o original. Verifique seu texto.`)
};

const it_input_restore_failed = /** @type {(inputs: Input_Restore_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Impossibile ripristinare l’originale. Controlla il testo.`)
};

const ar_input_restore_failed = /** @type {(inputs: Input_Restore_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`تعذّرت استعادة النص الأصلي. يُرجى مراجعة نصّك.`)
};

/**
* | output |
* | --- |
* | "Couldn’t restore the original. Please check your text." |
*
* @param {Input_Restore_FailedInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const input_restore_failed = /** @type {((inputs?: Input_Restore_FailedInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Input_Restore_FailedInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_input_restore_failed(inputs)
	if (locale === "zh-TW") return zh_tw2_input_restore_failed(inputs)
	if (locale === "en") return en_input_restore_failed(inputs)
	if (locale === "ja") return ja_input_restore_failed(inputs)
	if (locale === "ko") return ko_input_restore_failed(inputs)
	if (locale === "fr") return fr_input_restore_failed(inputs)
	if (locale === "de") return de_input_restore_failed(inputs)
	if (locale === "es") return es_input_restore_failed(inputs)
	if (locale === "ru") return ru_input_restore_failed(inputs)
	if (locale === "pt") return pt_input_restore_failed(inputs)
	if (locale === "it") return it_input_restore_failed(inputs)
	return ar_input_restore_failed(inputs)
});