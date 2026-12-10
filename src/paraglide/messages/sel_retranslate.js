/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Sel_RetranslateInputs */

const zh_sel_retranslate = /** @type {(inputs: Sel_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`重新翻译`)
};

const zh_tw2_sel_retranslate = /** @type {(inputs: Sel_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`重新翻譯`)
};

const en_sel_retranslate = /** @type {(inputs: Sel_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Re-translate`)
};

const ja_sel_retranslate = /** @type {(inputs: Sel_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`再翻訳`)
};

const ko_sel_retranslate = /** @type {(inputs: Sel_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`다시 번역`)
};

const fr_sel_retranslate = /** @type {(inputs: Sel_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Retraduire`)
};

const de_sel_retranslate = /** @type {(inputs: Sel_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Neu übersetzen`)
};

const es_sel_retranslate = /** @type {(inputs: Sel_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Volver a traducir`)
};

const ru_sel_retranslate = /** @type {(inputs: Sel_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Перевести заново`)
};

const pt_sel_retranslate = /** @type {(inputs: Sel_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Traduzir novamente`)
};

const it_sel_retranslate = /** @type {(inputs: Sel_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ritraduci`)
};

const ar_sel_retranslate = /** @type {(inputs: Sel_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`إعادة الترجمة`)
};

/**
* | output |
* | --- |
* | "Re-translate" |
*
* @param {Sel_RetranslateInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const sel_retranslate = /** @type {((inputs?: Sel_RetranslateInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Sel_RetranslateInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_sel_retranslate(inputs)
	if (locale === "zh-TW") return zh_tw2_sel_retranslate(inputs)
	if (locale === "en") return en_sel_retranslate(inputs)
	if (locale === "ja") return ja_sel_retranslate(inputs)
	if (locale === "ko") return ko_sel_retranslate(inputs)
	if (locale === "fr") return fr_sel_retranslate(inputs)
	if (locale === "de") return de_sel_retranslate(inputs)
	if (locale === "es") return es_sel_retranslate(inputs)
	if (locale === "ru") return ru_sel_retranslate(inputs)
	if (locale === "pt") return pt_sel_retranslate(inputs)
	if (locale === "it") return it_sel_retranslate(inputs)
	return ar_sel_retranslate(inputs)
});