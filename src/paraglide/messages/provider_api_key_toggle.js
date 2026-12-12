/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Provider_Api_Key_ToggleInputs */

const zh_provider_api_key_toggle = /** @type {(inputs: Provider_Api_Key_ToggleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`显示或隐藏 API 密钥`)
};

const zh_tw2_provider_api_key_toggle = /** @type {(inputs: Provider_Api_Key_ToggleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`顯示或隱藏 API 金鑰`)
};

const en_provider_api_key_toggle = /** @type {(inputs: Provider_Api_Key_ToggleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Show or hide API key`)
};

const ja_provider_api_key_toggle = /** @type {(inputs: Provider_Api_Key_ToggleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`API キーの表示と非表示を切り替える`)
};

const ko_provider_api_key_toggle = /** @type {(inputs: Provider_Api_Key_ToggleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`API 키 표시 또는 숨기기`)
};

const fr_provider_api_key_toggle = /** @type {(inputs: Provider_Api_Key_ToggleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Afficher ou masquer la clé API`)
};

const de_provider_api_key_toggle = /** @type {(inputs: Provider_Api_Key_ToggleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`API-Schlüssel ein- oder ausblenden`)
};

const es_provider_api_key_toggle = /** @type {(inputs: Provider_Api_Key_ToggleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Mostrar u ocultar la clave API`)
};

const ru_provider_api_key_toggle = /** @type {(inputs: Provider_Api_Key_ToggleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Показать или скрыть API-ключ`)
};

const pt_provider_api_key_toggle = /** @type {(inputs: Provider_Api_Key_ToggleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Mostrar ou ocultar a chave de API`)
};

const it_provider_api_key_toggle = /** @type {(inputs: Provider_Api_Key_ToggleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Mostra o nascondi la chiave API`)
};

const ar_provider_api_key_toggle = /** @type {(inputs: Provider_Api_Key_ToggleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`إظهار مفتاح API أو إخفاؤه`)
};

/**
* | output |
* | --- |
* | "Show or hide API key" |
*
* @param {Provider_Api_Key_ToggleInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const provider_api_key_toggle = /** @type {((inputs?: Provider_Api_Key_ToggleInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Provider_Api_Key_ToggleInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_provider_api_key_toggle(inputs)
	if (locale === "zh-TW") return zh_tw2_provider_api_key_toggle(inputs)
	if (locale === "en") return en_provider_api_key_toggle(inputs)
	if (locale === "ja") return ja_provider_api_key_toggle(inputs)
	if (locale === "ko") return ko_provider_api_key_toggle(inputs)
	if (locale === "fr") return fr_provider_api_key_toggle(inputs)
	if (locale === "de") return de_provider_api_key_toggle(inputs)
	if (locale === "es") return es_provider_api_key_toggle(inputs)
	if (locale === "ru") return ru_provider_api_key_toggle(inputs)
	if (locale === "pt") return pt_provider_api_key_toggle(inputs)
	if (locale === "it") return it_provider_api_key_toggle(inputs)
	return ar_provider_api_key_toggle(inputs)
});