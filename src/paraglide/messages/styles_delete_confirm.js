/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{ name: NonNullable<unknown> }} Styles_Delete_ConfirmInputs */

const zh_styles_delete_confirm = /** @type {(inputs: Styles_Delete_ConfirmInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`删除样式“${i?.name}”及其翻译指令？`)
};

const zh_tw2_styles_delete_confirm = /** @type {(inputs: Styles_Delete_ConfirmInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`刪除樣式「${i?.name}」及其翻譯指令？`)
};

const en_styles_delete_confirm = /** @type {(inputs: Styles_Delete_ConfirmInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Delete “${i?.name}” and its translation instructions?`)
};

const ja_styles_delete_confirm = /** @type {(inputs: Styles_Delete_ConfirmInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`スタイル「${i?.name}」とその翻訳指示を削除しますか？`)
};

const ko_styles_delete_confirm = /** @type {(inputs: Styles_Delete_ConfirmInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`스타일 ‘${i?.name}’과 번역 지침을 삭제할까요?`)
};

const fr_styles_delete_confirm = /** @type {(inputs: Styles_Delete_ConfirmInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Supprimer le style « ${i?.name} » et ses consignes de traduction ?`)
};

const de_styles_delete_confirm = /** @type {(inputs: Styles_Delete_ConfirmInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`„${i?.name}“ und die zugehörigen Übersetzungsanweisungen löschen?`)
};

const es_styles_delete_confirm = /** @type {(inputs: Styles_Delete_ConfirmInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`¿Eliminar el estilo «${i?.name}» y sus instrucciones de traducción?`)
};

const ru_styles_delete_confirm = /** @type {(inputs: Styles_Delete_ConfirmInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Удалить стиль «${i?.name}» вместе с инструкциями по переводу?`)
};

const pt_styles_delete_confirm = /** @type {(inputs: Styles_Delete_ConfirmInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Excluir o estilo “${i?.name}” e suas instruções de tradução?`)
};

const it_styles_delete_confirm = /** @type {(inputs: Styles_Delete_ConfirmInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Eliminare lo stile «${i?.name}» e le sue istruzioni di traduzione?`)
};

const ar_styles_delete_confirm = /** @type {(inputs: Styles_Delete_ConfirmInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`هل تريد حذف النمط «${i?.name}» وتعليمات الترجمة الخاصة به؟`)
};

/**
* | output |
* | --- |
* | "Delete “{name}” and its translation instructions?" |
*
* @param {Styles_Delete_ConfirmInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const styles_delete_confirm = /** @type {((inputs: Styles_Delete_ConfirmInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Styles_Delete_ConfirmInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_styles_delete_confirm(inputs)
	if (locale === "zh-TW") return zh_tw2_styles_delete_confirm(inputs)
	if (locale === "en") return en_styles_delete_confirm(inputs)
	if (locale === "ja") return ja_styles_delete_confirm(inputs)
	if (locale === "ko") return ko_styles_delete_confirm(inputs)
	if (locale === "fr") return fr_styles_delete_confirm(inputs)
	if (locale === "de") return de_styles_delete_confirm(inputs)
	if (locale === "es") return es_styles_delete_confirm(inputs)
	if (locale === "ru") return ru_styles_delete_confirm(inputs)
	if (locale === "pt") return pt_styles_delete_confirm(inputs)
	if (locale === "it") return it_styles_delete_confirm(inputs)
	return ar_styles_delete_confirm(inputs)
});