/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Backup_Http_TitleInputs */

const zh_backup_http_title = /** @type {(inputs: Backup_Http_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`通过 HTTP 验证？`)
};

const zh_tw2_backup_http_title = /** @type {(inputs: Backup_Http_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`透過 HTTP 驗證？`)
};

const en_backup_http_title = /** @type {(inputs: Backup_Http_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Validate over HTTP?`)
};

const ja_backup_http_title = /** @type {(inputs: Backup_Http_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`HTTP で検証しますか？`)
};

const ko_backup_http_title = /** @type {(inputs: Backup_Http_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`HTTP로 검증할까요?`)
};

const fr_backup_http_title = /** @type {(inputs: Backup_Http_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Valider via HTTP ?`)
};

const de_backup_http_title = /** @type {(inputs: Backup_Http_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Über HTTP überprüfen?`)
};

const es_backup_http_title = /** @type {(inputs: Backup_Http_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`¿Validar por HTTP?`)
};

const ru_backup_http_title = /** @type {(inputs: Backup_Http_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Проверить по HTTP?`)
};

const pt_backup_http_title = /** @type {(inputs: Backup_Http_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Validar por HTTP?`)
};

const it_backup_http_title = /** @type {(inputs: Backup_Http_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Convalidare tramite HTTP?`)
};

const ar_backup_http_title = /** @type {(inputs: Backup_Http_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`هل تريد التحقّق عبر HTTP؟`)
};

/**
* | output |
* | --- |
* | "Validate over HTTP?" |
*
* @param {Backup_Http_TitleInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const backup_http_title = /** @type {((inputs?: Backup_Http_TitleInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Backup_Http_TitleInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_backup_http_title(inputs)
	if (locale === "zh-TW") return zh_tw2_backup_http_title(inputs)
	if (locale === "en") return en_backup_http_title(inputs)
	if (locale === "ja") return ja_backup_http_title(inputs)
	if (locale === "ko") return ko_backup_http_title(inputs)
	if (locale === "fr") return fr_backup_http_title(inputs)
	if (locale === "de") return de_backup_http_title(inputs)
	if (locale === "es") return es_backup_http_title(inputs)
	if (locale === "ru") return ru_backup_http_title(inputs)
	if (locale === "pt") return pt_backup_http_title(inputs)
	if (locale === "it") return it_backup_http_title(inputs)
	return ar_backup_http_title(inputs)
});