/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Provider_State_UnavailableInputs */

const zh_provider_state_unavailable = /** @type {(inputs: Provider_State_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`无法使用`)
};

const zh_tw2_provider_state_unavailable = /** @type {(inputs: Provider_State_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`無法使用`)
};

const en_provider_state_unavailable = /** @type {(inputs: Provider_State_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Unavailable`)
};

const ja_provider_state_unavailable = /** @type {(inputs: Provider_State_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`使用不可`)
};

const ko_provider_state_unavailable = /** @type {(inputs: Provider_State_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`사용 불가`)
};

const fr_provider_state_unavailable = /** @type {(inputs: Provider_State_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Indisponible`)
};

const de_provider_state_unavailable = /** @type {(inputs: Provider_State_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nicht verfügbar`)
};

const es_provider_state_unavailable = /** @type {(inputs: Provider_State_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No disponible`)
};

const ru_provider_state_unavailable = /** @type {(inputs: Provider_State_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Недоступен`)
};

const pt_provider_state_unavailable = /** @type {(inputs: Provider_State_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Indisponível`)
};

const it_provider_state_unavailable = /** @type {(inputs: Provider_State_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Non disponibile`)
};

const ar_provider_state_unavailable = /** @type {(inputs: Provider_State_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`غير متاح`)
};

/**
* | output |
* | --- |
* | "Unavailable" |
*
* @param {Provider_State_UnavailableInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const provider_state_unavailable = /** @type {((inputs?: Provider_State_UnavailableInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Provider_State_UnavailableInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_provider_state_unavailable(inputs)
	if (locale === "zh-TW") return zh_tw2_provider_state_unavailable(inputs)
	if (locale === "en") return en_provider_state_unavailable(inputs)
	if (locale === "ja") return ja_provider_state_unavailable(inputs)
	if (locale === "ko") return ko_provider_state_unavailable(inputs)
	if (locale === "fr") return fr_provider_state_unavailable(inputs)
	if (locale === "de") return de_provider_state_unavailable(inputs)
	if (locale === "es") return es_provider_state_unavailable(inputs)
	if (locale === "ru") return ru_provider_state_unavailable(inputs)
	if (locale === "pt") return pt_provider_state_unavailable(inputs)
	if (locale === "it") return it_provider_state_unavailable(inputs)
	return ar_provider_state_unavailable(inputs)
});