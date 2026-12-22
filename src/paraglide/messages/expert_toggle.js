/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Expert_ToggleInputs */

const zh_expert_toggle = /** @type {(inputs: Expert_ToggleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`专家模板`)
};

const zh_tw2_expert_toggle = /** @type {(inputs: Expert_ToggleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`專家範本`)
};

const en_expert_toggle = /** @type {(inputs: Expert_ToggleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Expert templates`)
};

const ja_expert_toggle = /** @type {(inputs: Expert_ToggleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`エキスパートテンプレート`)
};

const ko_expert_toggle = /** @type {(inputs: Expert_ToggleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`전문가 템플릿`)
};

const fr_expert_toggle = /** @type {(inputs: Expert_ToggleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Modèles experts`)
};

const de_expert_toggle = /** @type {(inputs: Expert_ToggleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Expertenvorlagen`)
};

const es_expert_toggle = /** @type {(inputs: Expert_ToggleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Plantillas avanzadas`)
};

const ru_expert_toggle = /** @type {(inputs: Expert_ToggleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Экспертные шаблоны`)
};

const pt_expert_toggle = /** @type {(inputs: Expert_ToggleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Templates avançados`)
};

const it_expert_toggle = /** @type {(inputs: Expert_ToggleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Template avanzati`)
};

const ar_expert_toggle = /** @type {(inputs: Expert_ToggleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`قوالب الخبراء`)
};

/**
* | output |
* | --- |
* | "Expert templates" |
*
* @param {Expert_ToggleInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const expert_toggle = /** @type {((inputs?: Expert_ToggleInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Expert_ToggleInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_expert_toggle(inputs)
	if (locale === "zh-TW") return zh_tw2_expert_toggle(inputs)
	if (locale === "en") return en_expert_toggle(inputs)
	if (locale === "ja") return ja_expert_toggle(inputs)
	if (locale === "ko") return ko_expert_toggle(inputs)
	if (locale === "fr") return fr_expert_toggle(inputs)
	if (locale === "de") return de_expert_toggle(inputs)
	if (locale === "es") return es_expert_toggle(inputs)
	if (locale === "ru") return ru_expert_toggle(inputs)
	if (locale === "pt") return pt_expert_toggle(inputs)
	if (locale === "it") return it_expert_toggle(inputs)
	return ar_expert_toggle(inputs)
});