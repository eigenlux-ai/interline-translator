/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Ball_RetranslateInputs */

const zh_ball_retranslate = /** @type {(inputs: Ball_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`重新翻译`)
};

const zh_tw2_ball_retranslate = /** @type {(inputs: Ball_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`重新翻譯`)
};

const en_ball_retranslate = /** @type {(inputs: Ball_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Re-translate`)
};

const ja_ball_retranslate = /** @type {(inputs: Ball_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`再翻訳`)
};

const ko_ball_retranslate = /** @type {(inputs: Ball_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`다시 번역`)
};

const fr_ball_retranslate = /** @type {(inputs: Ball_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Retraduire`)
};

const de_ball_retranslate = /** @type {(inputs: Ball_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Neu übersetzen`)
};

const es_ball_retranslate = /** @type {(inputs: Ball_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Volver a traducir`)
};

const ru_ball_retranslate = /** @type {(inputs: Ball_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Перевести заново`)
};

const pt_ball_retranslate = /** @type {(inputs: Ball_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Traduzir novamente`)
};

const it_ball_retranslate = /** @type {(inputs: Ball_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ritraduci`)
};

const ar_ball_retranslate = /** @type {(inputs: Ball_RetranslateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`إعادة الترجمة`)
};

/**
* | output |
* | --- |
* | "Re-translate" |
*
* @param {Ball_RetranslateInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const ball_retranslate = /** @type {((inputs?: Ball_RetranslateInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Ball_RetranslateInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_ball_retranslate(inputs)
	if (locale === "zh-TW") return zh_tw2_ball_retranslate(inputs)
	if (locale === "en") return en_ball_retranslate(inputs)
	if (locale === "ja") return ja_ball_retranslate(inputs)
	if (locale === "ko") return ko_ball_retranslate(inputs)
	if (locale === "fr") return fr_ball_retranslate(inputs)
	if (locale === "de") return de_ball_retranslate(inputs)
	if (locale === "es") return es_ball_retranslate(inputs)
	if (locale === "ru") return ru_ball_retranslate(inputs)
	if (locale === "pt") return pt_ball_retranslate(inputs)
	if (locale === "it") return it_ball_retranslate(inputs)
	return ar_ball_retranslate(inputs)
});