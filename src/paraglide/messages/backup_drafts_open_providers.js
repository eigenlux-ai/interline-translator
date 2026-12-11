/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Backup_Drafts_Open_ProvidersInputs */

const zh_backup_drafts_open_providers = /** @type {(inputs: Backup_Drafts_Open_ProvidersInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`前往引擎设置`)
};

const zh_tw2_backup_drafts_open_providers = /** @type {(inputs: Backup_Drafts_Open_ProvidersInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`前往引擎設定`)
};

const en_backup_drafts_open_providers = /** @type {(inputs: Backup_Drafts_Open_ProvidersInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Go to Engines`)
};

const ja_backup_drafts_open_providers = /** @type {(inputs: Backup_Drafts_Open_ProvidersInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`エンジン設定へ`)
};

const ko_backup_drafts_open_providers = /** @type {(inputs: Backup_Drafts_Open_ProvidersInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`엔진 설정으로 이동`)
};

const fr_backup_drafts_open_providers = /** @type {(inputs: Backup_Drafts_Open_ProvidersInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Aller aux moteurs`)
};

const de_backup_drafts_open_providers = /** @type {(inputs: Backup_Drafts_Open_ProvidersInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zu den Engines`)
};

const es_backup_drafts_open_providers = /** @type {(inputs: Backup_Drafts_Open_ProvidersInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ir a Motores`)
};

const ru_backup_drafts_open_providers = /** @type {(inputs: Backup_Drafts_Open_ProvidersInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Перейти к движкам`)
};

const pt_backup_drafts_open_providers = /** @type {(inputs: Backup_Drafts_Open_ProvidersInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ir para Mecanismos`)
};

const it_backup_drafts_open_providers = /** @type {(inputs: Backup_Drafts_Open_ProvidersInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vai ai motori`)
};

const ar_backup_drafts_open_providers = /** @type {(inputs: Backup_Drafts_Open_ProvidersInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`الانتقال إلى المحرّكات`)
};

/**
* | output |
* | --- |
* | "Go to Engines" |
*
* @param {Backup_Drafts_Open_ProvidersInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const backup_drafts_open_providers = /** @type {((inputs?: Backup_Drafts_Open_ProvidersInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Backup_Drafts_Open_ProvidersInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_backup_drafts_open_providers(inputs)
	if (locale === "zh-TW") return zh_tw2_backup_drafts_open_providers(inputs)
	if (locale === "en") return en_backup_drafts_open_providers(inputs)
	if (locale === "ja") return ja_backup_drafts_open_providers(inputs)
	if (locale === "ko") return ko_backup_drafts_open_providers(inputs)
	if (locale === "fr") return fr_backup_drafts_open_providers(inputs)
	if (locale === "de") return de_backup_drafts_open_providers(inputs)
	if (locale === "es") return es_backup_drafts_open_providers(inputs)
	if (locale === "ru") return ru_backup_drafts_open_providers(inputs)
	if (locale === "pt") return pt_backup_drafts_open_providers(inputs)
	if (locale === "it") return it_backup_drafts_open_providers(inputs)
	return ar_backup_drafts_open_providers(inputs)
});