/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{ name: NonNullable<unknown> }} Provider_Enable_AriaInputs */

const zh_provider_enable_aria = /** @type {(inputs: Provider_Enable_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`启用引擎“${i?.name}”`)
};

const zh_tw2_provider_enable_aria = /** @type {(inputs: Provider_Enable_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`啟用引擎「${i?.name}」`)
};

const en_provider_enable_aria = /** @type {(inputs: Provider_Enable_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Enable engine “${i?.name}”`)
};

const ja_provider_enable_aria = /** @type {(inputs: Provider_Enable_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`エンジン「${i?.name}」を有効にする`)
};

const ko_provider_enable_aria = /** @type {(inputs: Provider_Enable_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`엔진 ‘${i?.name}’ 사용`)
};

const fr_provider_enable_aria = /** @type {(inputs: Provider_Enable_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Activer le moteur « ${i?.name} »`)
};

const de_provider_enable_aria = /** @type {(inputs: Provider_Enable_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Engine „${i?.name}“ aktivieren`)
};

const es_provider_enable_aria = /** @type {(inputs: Provider_Enable_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Activar el motor «${i?.name}»`)
};

const ru_provider_enable_aria = /** @type {(inputs: Provider_Enable_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Включить движок «${i?.name}»`)
};

const pt_provider_enable_aria = /** @type {(inputs: Provider_Enable_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Ativar o mecanismo “${i?.name}”`)
};

const it_provider_enable_aria = /** @type {(inputs: Provider_Enable_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Abilita il motore «${i?.name}»`)
};

const ar_provider_enable_aria = /** @type {(inputs: Provider_Enable_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`تفعيل المحرّك «${i?.name}»`)
};

/**
* | output |
* | --- |
* | "Enable engine “{name}”" |
*
* @param {Provider_Enable_AriaInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const provider_enable_aria = /** @type {((inputs: Provider_Enable_AriaInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Provider_Enable_AriaInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_provider_enable_aria(inputs)
	if (locale === "zh-TW") return zh_tw2_provider_enable_aria(inputs)
	if (locale === "en") return en_provider_enable_aria(inputs)
	if (locale === "ja") return ja_provider_enable_aria(inputs)
	if (locale === "ko") return ko_provider_enable_aria(inputs)
	if (locale === "fr") return fr_provider_enable_aria(inputs)
	if (locale === "de") return de_provider_enable_aria(inputs)
	if (locale === "es") return es_provider_enable_aria(inputs)
	if (locale === "ru") return ru_provider_enable_aria(inputs)
	if (locale === "pt") return pt_provider_enable_aria(inputs)
	if (locale === "it") return it_provider_enable_aria(inputs)
	return ar_provider_enable_aria(inputs)
});