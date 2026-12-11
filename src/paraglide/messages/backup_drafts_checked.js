/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{ passed: NonNullable<unknown>, failed: NonNullable<unknown> }} Backup_Drafts_CheckedInputs */

const zh_backup_drafts_checked = /** @type {(inputs: Backup_Drafts_CheckedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`通过 ${i?.passed} 个，失败 ${i?.failed} 个。`)
};

const zh_tw2_backup_drafts_checked = /** @type {(inputs: Backup_Drafts_CheckedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`通過 ${i?.passed} 個，失敗 ${i?.failed} 個。`)
};

const en_backup_drafts_checked = /** @type {(inputs: Backup_Drafts_CheckedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Passed: ${i?.passed}. Failed: ${i?.failed}.`)
};

const ja_backup_drafts_checked = /** @type {(inputs: Backup_Drafts_CheckedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`合格 ${i?.passed} 件、失敗 ${i?.failed} 件。`)
};

const ko_backup_drafts_checked = /** @type {(inputs: Backup_Drafts_CheckedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`통과 ${i?.passed}개, 실패 ${i?.failed}개.`)
};

const fr_backup_drafts_checked = /** @type {(inputs: Backup_Drafts_CheckedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Réussis : ${i?.passed}. Échecs : ${i?.failed}.`)
};

const de_backup_drafts_checked = /** @type {(inputs: Backup_Drafts_CheckedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Bestanden: ${i?.passed}. Fehlgeschlagen: ${i?.failed}.`)
};

const es_backup_drafts_checked = /** @type {(inputs: Backup_Drafts_CheckedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Correctos: ${i?.passed}. Fallidos: ${i?.failed}.`)
};

const ru_backup_drafts_checked = /** @type {(inputs: Backup_Drafts_CheckedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Успешно: ${i?.passed}. С ошибкой: ${i?.failed}.`)
};

const pt_backup_drafts_checked = /** @type {(inputs: Backup_Drafts_CheckedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Aprovados: ${i?.passed}. Com falha: ${i?.failed}.`)
};

const it_backup_drafts_checked = /** @type {(inputs: Backup_Drafts_CheckedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Superati: ${i?.passed}. Non riusciti: ${i?.failed}.`)
};

const ar_backup_drafts_checked = /** @type {(inputs: Backup_Drafts_CheckedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`نجح: ${i?.passed}. فشل: ${i?.failed}.`)
};

/**
* | output |
* | --- |
* | "Passed: {passed}. Failed: {failed}." |
*
* @param {Backup_Drafts_CheckedInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const backup_drafts_checked = /** @type {((inputs: Backup_Drafts_CheckedInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Backup_Drafts_CheckedInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_backup_drafts_checked(inputs)
	if (locale === "zh-TW") return zh_tw2_backup_drafts_checked(inputs)
	if (locale === "en") return en_backup_drafts_checked(inputs)
	if (locale === "ja") return ja_backup_drafts_checked(inputs)
	if (locale === "ko") return ko_backup_drafts_checked(inputs)
	if (locale === "fr") return fr_backup_drafts_checked(inputs)
	if (locale === "de") return de_backup_drafts_checked(inputs)
	if (locale === "es") return es_backup_drafts_checked(inputs)
	if (locale === "ru") return ru_backup_drafts_checked(inputs)
	if (locale === "pt") return pt_backup_drafts_checked(inputs)
	if (locale === "it") return it_backup_drafts_checked(inputs)
	return ar_backup_drafts_checked(inputs)
});