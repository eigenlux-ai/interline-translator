/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{ pattern: NonNullable<unknown> }} Site_Rule_ModeInputs */

const zh_site_rule_mode = /** @type {(inputs: Site_Rule_ModeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.pattern} 的翻译模式`)
};

const zh_tw2_site_rule_mode = /** @type {(inputs: Site_Rule_ModeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.pattern} 的翻譯模式`)
};

const en_site_rule_mode = /** @type {(inputs: Site_Rule_ModeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Translation mode for ${i?.pattern}`)
};

const ja_site_rule_mode = /** @type {(inputs: Site_Rule_ModeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.pattern} の翻訳モード`)
};

const ko_site_rule_mode = /** @type {(inputs: Site_Rule_ModeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.pattern}의 번역 모드`)
};

const fr_site_rule_mode = /** @type {(inputs: Site_Rule_ModeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Mode de traduction pour ${i?.pattern}`)
};

const de_site_rule_mode = /** @type {(inputs: Site_Rule_ModeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Übersetzungsmodus für ${i?.pattern}`)
};

const es_site_rule_mode = /** @type {(inputs: Site_Rule_ModeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Modo de traducción para ${i?.pattern}`)
};

const ru_site_rule_mode = /** @type {(inputs: Site_Rule_ModeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Режим перевода для ${i?.pattern}`)
};

const pt_site_rule_mode = /** @type {(inputs: Site_Rule_ModeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Modo de tradução para ${i?.pattern}`)
};

const it_site_rule_mode = /** @type {(inputs: Site_Rule_ModeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Modalità di traduzione per ${i?.pattern}`)
};

const ar_site_rule_mode = /** @type {(inputs: Site_Rule_ModeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`وضع الترجمة للموقع ${i?.pattern}`)
};

/**
* | output |
* | --- |
* | "Translation mode for {pattern}" |
*
* @param {Site_Rule_ModeInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const site_rule_mode = /** @type {((inputs: Site_Rule_ModeInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Site_Rule_ModeInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_site_rule_mode(inputs)
	if (locale === "zh-TW") return zh_tw2_site_rule_mode(inputs)
	if (locale === "en") return en_site_rule_mode(inputs)
	if (locale === "ja") return ja_site_rule_mode(inputs)
	if (locale === "ko") return ko_site_rule_mode(inputs)
	if (locale === "fr") return fr_site_rule_mode(inputs)
	if (locale === "de") return de_site_rule_mode(inputs)
	if (locale === "es") return es_site_rule_mode(inputs)
	if (locale === "ru") return ru_site_rule_mode(inputs)
	if (locale === "pt") return pt_site_rule_mode(inputs)
	if (locale === "it") return it_site_rule_mode(inputs)
	return ar_site_rule_mode(inputs)
});