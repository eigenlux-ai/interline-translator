/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{ pattern: NonNullable<unknown> }} Styles_Rule_Remove_AriaInputs */

const zh_styles_rule_remove_aria = /** @type {(inputs: Styles_Rule_Remove_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`移除 ${i?.pattern} 的规则`)
};

const zh_tw2_styles_rule_remove_aria = /** @type {(inputs: Styles_Rule_Remove_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`移除 ${i?.pattern} 的規則`)
};

const en_styles_rule_remove_aria = /** @type {(inputs: Styles_Rule_Remove_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Remove rule for ${i?.pattern}`)
};

const ja_styles_rule_remove_aria = /** @type {(inputs: Styles_Rule_Remove_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.pattern} のルールを削除`)
};

const ko_styles_rule_remove_aria = /** @type {(inputs: Styles_Rule_Remove_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.pattern} 규칙 제거`)
};

const fr_styles_rule_remove_aria = /** @type {(inputs: Styles_Rule_Remove_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Retirer la règle pour ${i?.pattern}`)
};

const de_styles_rule_remove_aria = /** @type {(inputs: Styles_Rule_Remove_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Regel für ${i?.pattern} entfernen`)
};

const es_styles_rule_remove_aria = /** @type {(inputs: Styles_Rule_Remove_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Quitar la regla de ${i?.pattern}`)
};

const ru_styles_rule_remove_aria = /** @type {(inputs: Styles_Rule_Remove_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Убрать правило для ${i?.pattern}`)
};

const pt_styles_rule_remove_aria = /** @type {(inputs: Styles_Rule_Remove_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Remover a regra para ${i?.pattern}`)
};

const it_styles_rule_remove_aria = /** @type {(inputs: Styles_Rule_Remove_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Rimuovi la regola per ${i?.pattern}`)
};

const ar_styles_rule_remove_aria = /** @type {(inputs: Styles_Rule_Remove_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`إزالة قاعدة ${i?.pattern}`)
};

/**
* | output |
* | --- |
* | "Remove rule for {pattern}" |
*
* @param {Styles_Rule_Remove_AriaInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const styles_rule_remove_aria = /** @type {((inputs: Styles_Rule_Remove_AriaInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Styles_Rule_Remove_AriaInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_styles_rule_remove_aria(inputs)
	if (locale === "zh-TW") return zh_tw2_styles_rule_remove_aria(inputs)
	if (locale === "en") return en_styles_rule_remove_aria(inputs)
	if (locale === "ja") return ja_styles_rule_remove_aria(inputs)
	if (locale === "ko") return ko_styles_rule_remove_aria(inputs)
	if (locale === "fr") return fr_styles_rule_remove_aria(inputs)
	if (locale === "de") return de_styles_rule_remove_aria(inputs)
	if (locale === "es") return es_styles_rule_remove_aria(inputs)
	if (locale === "ru") return ru_styles_rule_remove_aria(inputs)
	if (locale === "pt") return pt_styles_rule_remove_aria(inputs)
	if (locale === "it") return it_styles_rule_remove_aria(inputs)
	return ar_styles_rule_remove_aria(inputs)
});