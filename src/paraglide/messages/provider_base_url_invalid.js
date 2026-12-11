/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Provider_Base_Url_InvalidInputs */

const zh_provider_base_url_invalid = /** @type {(inputs: Provider_Base_Url_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`请输入以 http:// 或 https:// 开头的地址。`)
};

const zh_tw2_provider_base_url_invalid = /** @type {(inputs: Provider_Base_Url_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`請輸入以 http:// 或 https:// 開頭的網址。`)
};

const en_provider_base_url_invalid = /** @type {(inputs: Provider_Base_Url_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Enter an address that starts with http:// or https://.`)
};

const ja_provider_base_url_invalid = /** @type {(inputs: Provider_Base_Url_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`http:// または https:// で始まるアドレスを入力してください。`)
};

const ko_provider_base_url_invalid = /** @type {(inputs: Provider_Base_Url_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`http:// 또는 https://로 시작하는 주소를 입력하세요.`)
};

const fr_provider_base_url_invalid = /** @type {(inputs: Provider_Base_Url_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Saisissez une adresse commençant par http:// ou https://.`)
};

const de_provider_base_url_invalid = /** @type {(inputs: Provider_Base_Url_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Gib eine Adresse ein, die mit http:// oder https:// beginnt.`)
};

const es_provider_base_url_invalid = /** @type {(inputs: Provider_Base_Url_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Introduce una dirección que empiece por http:// o https://.`)
};

const ru_provider_base_url_invalid = /** @type {(inputs: Provider_Base_Url_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Введите адрес, начинающийся с http:// или https://.`)
};

const pt_provider_base_url_invalid = /** @type {(inputs: Provider_Base_Url_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Insira um endereço que comece com http:// ou https://.`)
};

const it_provider_base_url_invalid = /** @type {(inputs: Provider_Base_Url_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Inserisci un indirizzo che inizi con http:// o https://.`)
};

const ar_provider_base_url_invalid = /** @type {(inputs: Provider_Base_Url_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`أدخل عنوانًا يبدأ بـ http:// أو https://.`)
};

/**
* | output |
* | --- |
* | "Enter an address that starts with http:// or https://." |
*
* @param {Provider_Base_Url_InvalidInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const provider_base_url_invalid = /** @type {((inputs?: Provider_Base_Url_InvalidInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Provider_Base_Url_InvalidInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_provider_base_url_invalid(inputs)
	if (locale === "zh-TW") return zh_tw2_provider_base_url_invalid(inputs)
	if (locale === "en") return en_provider_base_url_invalid(inputs)
	if (locale === "ja") return ja_provider_base_url_invalid(inputs)
	if (locale === "ko") return ko_provider_base_url_invalid(inputs)
	if (locale === "fr") return fr_provider_base_url_invalid(inputs)
	if (locale === "de") return de_provider_base_url_invalid(inputs)
	if (locale === "es") return es_provider_base_url_invalid(inputs)
	if (locale === "ru") return ru_provider_base_url_invalid(inputs)
	if (locale === "pt") return pt_provider_base_url_invalid(inputs)
	if (locale === "it") return it_provider_base_url_invalid(inputs)
	return ar_provider_base_url_invalid(inputs)
});