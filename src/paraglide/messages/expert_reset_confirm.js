/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Expert_Reset_ConfirmInputs */

const zh_expert_reset_confirm = /** @type {(inputs: Expert_Reset_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`清空全部三个自定义提示词模板？`)
};

const zh_tw2_expert_reset_confirm = /** @type {(inputs: Expert_Reset_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`清空全部三個自訂提示詞範本？`)
};

const en_expert_reset_confirm = /** @type {(inputs: Expert_Reset_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Clear all three custom prompt templates?`)
};

const ja_expert_reset_confirm = /** @type {(inputs: Expert_Reset_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`カスタムプロンプトテンプレートを3つとも消去しますか？`)
};

const ko_expert_reset_confirm = /** @type {(inputs: Expert_Reset_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`사용자 지정 프롬프트 템플릿 3개를 모두 지울까요?`)
};

const fr_expert_reset_confirm = /** @type {(inputs: Expert_Reset_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Effacer les trois modèles d’instructions personnalisés ?`)
};

const de_expert_reset_confirm = /** @type {(inputs: Expert_Reset_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Alle drei eigenen Prompt-Vorlagen leeren?`)
};

const es_expert_reset_confirm = /** @type {(inputs: Expert_Reset_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`¿Borrar las tres plantillas de instrucciones personalizadas?`)
};

const ru_expert_reset_confirm = /** @type {(inputs: Expert_Reset_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Очистить все три пользовательских шаблона инструкций?`)
};

const pt_expert_reset_confirm = /** @type {(inputs: Expert_Reset_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Limpar os três modelos de instruções personalizados?`)
};

const it_expert_reset_confirm = /** @type {(inputs: Expert_Reset_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cancellare tutti e tre i modelli di istruzioni personalizzati?`)
};

const ar_expert_reset_confirm = /** @type {(inputs: Expert_Reset_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`هل تريد مسح قوالب التعليمات المخصّصة الثلاثة كلها؟`)
};

/**
* | output |
* | --- |
* | "Clear all three custom prompt templates?" |
*
* @param {Expert_Reset_ConfirmInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const expert_reset_confirm = /** @type {((inputs?: Expert_Reset_ConfirmInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Expert_Reset_ConfirmInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_expert_reset_confirm(inputs)
	if (locale === "zh-TW") return zh_tw2_expert_reset_confirm(inputs)
	if (locale === "en") return en_expert_reset_confirm(inputs)
	if (locale === "ja") return ja_expert_reset_confirm(inputs)
	if (locale === "ko") return ko_expert_reset_confirm(inputs)
	if (locale === "fr") return fr_expert_reset_confirm(inputs)
	if (locale === "de") return de_expert_reset_confirm(inputs)
	if (locale === "es") return es_expert_reset_confirm(inputs)
	if (locale === "ru") return ru_expert_reset_confirm(inputs)
	if (locale === "pt") return pt_expert_reset_confirm(inputs)
	if (locale === "it") return it_expert_reset_confirm(inputs)
	return ar_expert_reset_confirm(inputs)
});