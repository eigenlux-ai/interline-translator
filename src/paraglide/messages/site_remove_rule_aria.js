/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{ pattern: NonNullable<unknown> }} Site_Remove_Rule_AriaInputs */

const zh_site_remove_rule_aria = /** @type {(inputs: Site_Remove_Rule_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`移除 ${i?.pattern} 的规则`)
};

const zh_tw2_site_remove_rule_aria = /** @type {(inputs: Site_Remove_Rule_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`移除 ${i?.pattern} 的規則`)
};

const en_site_remove_rule_aria = /** @type {(inputs: Site_Remove_Rule_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Remove rule for ${i?.pattern}`)
};

const ja_site_remove_rule_aria = /** @type {(inputs: Site_Remove_Rule_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.pattern} のルールを削除`)
};

const ko_site_remove_rule_aria = /** @type {(inputs: Site_Remove_Rule_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.pattern} 규칙 제거`)
};

const fr_site_remove_rule_aria = /** @type {(inputs: Site_Remove_Rule_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Retirer la règle pour ${i?.pattern}`)
};

const de_site_remove_rule_aria = /** @type {(inputs: Site_Remove_Rule_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Regel für ${i?.pattern} entfernen`)
};

const es_site_remove_rule_aria = /** @type {(inputs: Site_Remove_Rule_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Quitar la regla de ${i?.pattern}`)
};

const ru_site_remove_rule_aria = /** @type {(inputs: Site_Remove_Rule_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Убрать правило для ${i?.pattern}`)
};

const pt_site_remove_rule_aria = /** @type {(inputs: Site_Remove_Rule_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Remover a regra para ${i?.pattern}`)
};

const it_site_remove_rule_aria = /** @type {(inputs: Site_Remove_Rule_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Rimuovi la regola per ${i?.pattern}`)
};

const ar_site_remove_rule_aria = /** @type {(inputs: Site_Remove_Rule_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`إزالة قاعدة ${i?.pattern}`)
};

/**
* | output |
* | --- |
* | "Remove rule for {pattern}" |
*
* @param {Site_Remove_Rule_AriaInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const site_remove_rule_aria = /** @type {((inputs: Site_Remove_Rule_AriaInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Site_Remove_Rule_AriaInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_site_remove_rule_aria(inputs)
	if (locale === "zh-TW") return zh_tw2_site_remove_rule_aria(inputs)
	if (locale === "en") return en_site_remove_rule_aria(inputs)
	if (locale === "ja") return ja_site_remove_rule_aria(inputs)
	if (locale === "ko") return ko_site_remove_rule_aria(inputs)
	if (locale === "fr") return fr_site_remove_rule_aria(inputs)
	if (locale === "de") return de_site_remove_rule_aria(inputs)
	if (locale === "es") return es_site_remove_rule_aria(inputs)
	if (locale === "ru") return ru_site_remove_rule_aria(inputs)
	if (locale === "pt") return pt_site_remove_rule_aria(inputs)
	if (locale === "it") return it_site_remove_rule_aria(inputs)
	return ar_site_remove_rule_aria(inputs)
});