/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Sel_Copy_FailedInputs */

const zh_sel_copy_failed = /** @type {(inputs: Sel_Copy_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`复制失败，请选中译文手动复制。`)
};

const zh_tw2_sel_copy_failed = /** @type {(inputs: Sel_Copy_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`複製失敗，請選取譯文手動複製。`)
};

const en_sel_copy_failed = /** @type {(inputs: Sel_Copy_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Couldn’t copy. Select the translation and copy it yourself.`)
};

const ja_sel_copy_failed = /** @type {(inputs: Sel_Copy_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`コピーできませんでした。訳文を選択して手動でコピーしてください。`)
};

const ko_sel_copy_failed = /** @type {(inputs: Sel_Copy_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`복사하지 못했습니다. 번역문을 선택해 직접 복사하세요.`)
};

const fr_sel_copy_failed = /** @type {(inputs: Sel_Copy_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Échec de la copie. Sélectionnez la traduction et copiez-la manuellement.`)
};

const de_sel_copy_failed = /** @type {(inputs: Sel_Copy_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kopieren fehlgeschlagen. Markieren Sie die Übersetzung und kopieren Sie sie manuell.`)
};

const es_sel_copy_failed = /** @type {(inputs: Sel_Copy_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No se pudo copiar. Selecciona la traducción y cópiala manualmente.`)
};

const ru_sel_copy_failed = /** @type {(inputs: Sel_Copy_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Не удалось скопировать. Выделите перевод и скопируйте его вручную.`)
};

const pt_sel_copy_failed = /** @type {(inputs: Sel_Copy_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Não foi possível copiar. Selecione a tradução e copie-a manualmente.`)
};

const it_sel_copy_failed = /** @type {(inputs: Sel_Copy_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Copia non riuscita. Seleziona la traduzione e copiala manualmente.`)
};

const ar_sel_copy_failed = /** @type {(inputs: Sel_Copy_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`تعذّر النسخ. حدّد الترجمة وانسخها يدويًا.`)
};

/**
* | output |
* | --- |
* | "Couldn’t copy. Select the translation and copy it yourself." |
*
* @param {Sel_Copy_FailedInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const sel_copy_failed = /** @type {((inputs?: Sel_Copy_FailedInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Sel_Copy_FailedInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_sel_copy_failed(inputs)
	if (locale === "zh-TW") return zh_tw2_sel_copy_failed(inputs)
	if (locale === "en") return en_sel_copy_failed(inputs)
	if (locale === "ja") return ja_sel_copy_failed(inputs)
	if (locale === "ko") return ko_sel_copy_failed(inputs)
	if (locale === "fr") return fr_sel_copy_failed(inputs)
	if (locale === "de") return de_sel_copy_failed(inputs)
	if (locale === "es") return es_sel_copy_failed(inputs)
	if (locale === "ru") return ru_sel_copy_failed(inputs)
	if (locale === "pt") return pt_sel_copy_failed(inputs)
	if (locale === "it") return it_sel_copy_failed(inputs)
	return ar_sel_copy_failed(inputs)
});