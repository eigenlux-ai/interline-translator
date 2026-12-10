/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_FailedInputs */

const zh_cache_failed = /** @type {(inputs: Cache_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`操作失败，请重试。`)
};

const zh_tw2_cache_failed = /** @type {(inputs: Cache_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`操作失敗，請重試。`)
};

const en_cache_failed = /** @type {(inputs: Cache_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Something went wrong. Please try again.`)
};

const ja_cache_failed = /** @type {(inputs: Cache_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`操作に失敗しました。もう一度お試しください。`)
};

const ko_cache_failed = /** @type {(inputs: Cache_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`작업에 실패했습니다. 다시 시도해 주세요.`)
};

const fr_cache_failed = /** @type {(inputs: Cache_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Une erreur est survenue. Veuillez réessayer.`)
};

const de_cache_failed = /** @type {(inputs: Cache_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vorgang fehlgeschlagen. Bitte erneut versuchen.`)
};

const es_cache_failed = /** @type {(inputs: Cache_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Algo salió mal. Inténtalo de nuevo.`)
};

const ru_cache_failed = /** @type {(inputs: Cache_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Не удалось выполнить действие. Повторите попытку.`)
};

const pt_cache_failed = /** @type {(inputs: Cache_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Algo deu errado. Tente novamente.`)
};

const it_cache_failed = /** @type {(inputs: Cache_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Qualcosa è andato storto. Riprova.`)
};

const ar_cache_failed = /** @type {(inputs: Cache_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`حدث خطأ. يرجى المحاولة مرة أخرى.`)
};

/**
* | output |
* | --- |
* | "Something went wrong. Please try again." |
*
* @param {Cache_FailedInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_failed = /** @type {((inputs?: Cache_FailedInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_FailedInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_failed(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_failed(inputs)
	if (locale === "en") return en_cache_failed(inputs)
	if (locale === "ja") return ja_cache_failed(inputs)
	if (locale === "ko") return ko_cache_failed(inputs)
	if (locale === "fr") return fr_cache_failed(inputs)
	if (locale === "de") return de_cache_failed(inputs)
	if (locale === "es") return es_cache_failed(inputs)
	if (locale === "ru") return ru_cache_failed(inputs)
	if (locale === "pt") return pt_cache_failed(inputs)
	if (locale === "it") return it_cache_failed(inputs)
	return ar_cache_failed(inputs)
});