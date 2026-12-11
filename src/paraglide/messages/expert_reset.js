/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Expert_ResetInputs */

const zh_expert_reset = /** @type {(inputs: Expert_ResetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`清空专家模板`)
};

const zh_tw2_expert_reset = /** @type {(inputs: Expert_ResetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`清空專家範本`)
};

const en_expert_reset = /** @type {(inputs: Expert_ResetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Clear expert templates`)
};

const ja_expert_reset = /** @type {(inputs: Expert_ResetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`エキスパートテンプレートを消去`)
};

const ko_expert_reset = /** @type {(inputs: Expert_ResetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`전문가 템플릿 지우기`)
};

const fr_expert_reset = /** @type {(inputs: Expert_ResetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Effacer les modèles experts`)
};

const de_expert_reset = /** @type {(inputs: Expert_ResetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Expertenvorlagen leeren`)
};

const es_expert_reset = /** @type {(inputs: Expert_ResetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Borrar las plantillas avanzadas`)
};

const ru_expert_reset = /** @type {(inputs: Expert_ResetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Очистить экспертные шаблоны`)
};

const pt_expert_reset = /** @type {(inputs: Expert_ResetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Limpar os modelos avançados`)
};

const it_expert_reset = /** @type {(inputs: Expert_ResetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cancella i modelli avanzati`)
};

const ar_expert_reset = /** @type {(inputs: Expert_ResetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`مسح قوالب الخبراء`)
};

/**
* | output |
* | --- |
* | "Clear expert templates" |
*
* @param {Expert_ResetInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const expert_reset = /** @type {((inputs?: Expert_ResetInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Expert_ResetInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_expert_reset(inputs)
	if (locale === "zh-TW") return zh_tw2_expert_reset(inputs)
	if (locale === "en") return en_expert_reset(inputs)
	if (locale === "ja") return ja_expert_reset(inputs)
	if (locale === "ko") return ko_expert_reset(inputs)
	if (locale === "fr") return fr_expert_reset(inputs)
	if (locale === "de") return de_expert_reset(inputs)
	if (locale === "es") return es_expert_reset(inputs)
	if (locale === "ru") return ru_expert_reset(inputs)
	if (locale === "pt") return pt_expert_reset(inputs)
	if (locale === "it") return it_expert_reset(inputs)
	return ar_expert_reset(inputs)
});