/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_Days_ErrorInputs */

const zh_cache_days_error = /** @type {(inputs: Cache_Days_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`请输入 1–365 之间的整数`)
};

const zh_tw2_cache_days_error = /** @type {(inputs: Cache_Days_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`請輸入 1–365 之間的整數`)
};

const en_cache_days_error = /** @type {(inputs: Cache_Days_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Enter a whole number from 1 to 365`)
};

const ja_cache_days_error = /** @type {(inputs: Cache_Days_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`1〜365 の整数を入力してください`)
};

const ko_cache_days_error = /** @type {(inputs: Cache_Days_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`1~365 사이의 정수를 입력하세요`)
};

const fr_cache_days_error = /** @type {(inputs: Cache_Days_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Saisissez un nombre entier entre 1 et 365`)
};

const de_cache_days_error = /** @type {(inputs: Cache_Days_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Bitte eine ganze Zahl von 1 bis 365 eingeben`)
};

const es_cache_days_error = /** @type {(inputs: Cache_Days_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Introduce un número entero entre 1 y 365`)
};

const ru_cache_days_error = /** @type {(inputs: Cache_Days_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Введите целое число от 1 до 365`)
};

const pt_cache_days_error = /** @type {(inputs: Cache_Days_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Introduza um número inteiro de 1 a 365`)
};

const it_cache_days_error = /** @type {(inputs: Cache_Days_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Inserisci un numero intero da 1 a 365`)
};

const ar_cache_days_error = /** @type {(inputs: Cache_Days_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`أدخل عددًا صحيحًا من 1 إلى 365`)
};

/**
* | output |
* | --- |
* | "Enter a whole number from 1 to 365" |
*
* @param {Cache_Days_ErrorInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_days_error = /** @type {((inputs?: Cache_Days_ErrorInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_Days_ErrorInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_days_error(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_days_error(inputs)
	if (locale === "en") return en_cache_days_error(inputs)
	if (locale === "ja") return ja_cache_days_error(inputs)
	if (locale === "ko") return ko_cache_days_error(inputs)
	if (locale === "fr") return fr_cache_days_error(inputs)
	if (locale === "de") return de_cache_days_error(inputs)
	if (locale === "es") return es_cache_days_error(inputs)
	if (locale === "ru") return ru_cache_days_error(inputs)
	if (locale === "pt") return pt_cache_days_error(inputs)
	if (locale === "it") return it_cache_days_error(inputs)
	return ar_cache_days_error(inputs)
});