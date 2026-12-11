/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Provider_Notice_Open_SettingsInputs */

const zh_provider_notice_open_settings = /** @type {(inputs: Provider_Notice_Open_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`打开设置`)
};

const zh_tw2_provider_notice_open_settings = /** @type {(inputs: Provider_Notice_Open_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`開啟設定`)
};

const en_provider_notice_open_settings = /** @type {(inputs: Provider_Notice_Open_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Open Settings`)
};

const ja_provider_notice_open_settings = /** @type {(inputs: Provider_Notice_Open_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`設定を開く`)
};

const ko_provider_notice_open_settings = /** @type {(inputs: Provider_Notice_Open_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`설정 열기`)
};

const fr_provider_notice_open_settings = /** @type {(inputs: Provider_Notice_Open_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ouvrir les paramètres`)
};

const de_provider_notice_open_settings = /** @type {(inputs: Provider_Notice_Open_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Einstellungen öffnen`)
};

const es_provider_notice_open_settings = /** @type {(inputs: Provider_Notice_Open_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Abrir Ajustes`)
};

const ru_provider_notice_open_settings = /** @type {(inputs: Provider_Notice_Open_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Открыть настройки`)
};

const pt_provider_notice_open_settings = /** @type {(inputs: Provider_Notice_Open_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Abrir Configurações`)
};

const it_provider_notice_open_settings = /** @type {(inputs: Provider_Notice_Open_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Apri Impostazioni`)
};

const ar_provider_notice_open_settings = /** @type {(inputs: Provider_Notice_Open_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`فتح الإعدادات`)
};

/**
* | output |
* | --- |
* | "Open Settings" |
*
* @param {Provider_Notice_Open_SettingsInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const provider_notice_open_settings = /** @type {((inputs?: Provider_Notice_Open_SettingsInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Provider_Notice_Open_SettingsInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_provider_notice_open_settings(inputs)
	if (locale === "zh-TW") return zh_tw2_provider_notice_open_settings(inputs)
	if (locale === "en") return en_provider_notice_open_settings(inputs)
	if (locale === "ja") return ja_provider_notice_open_settings(inputs)
	if (locale === "ko") return ko_provider_notice_open_settings(inputs)
	if (locale === "fr") return fr_provider_notice_open_settings(inputs)
	if (locale === "de") return de_provider_notice_open_settings(inputs)
	if (locale === "es") return es_provider_notice_open_settings(inputs)
	if (locale === "ru") return ru_provider_notice_open_settings(inputs)
	if (locale === "pt") return pt_provider_notice_open_settings(inputs)
	if (locale === "it") return it_provider_notice_open_settings(inputs)
	return ar_provider_notice_open_settings(inputs)
});