/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{ count: NonNullable<unknown> }} Backup_Drafts_ValidateInputs */

const zh_backup_drafts_validate = /** @type {(inputs: Backup_Drafts_ValidateInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`立即验证（${i?.count} 个）`)
};

const zh_tw2_backup_drafts_validate = /** @type {(inputs: Backup_Drafts_ValidateInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`立即驗證（${i?.count} 個）`)
};

const en_backup_drafts_validate = /** @type {(inputs: Backup_Drafts_ValidateInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Validate now (${i?.count})`)
};

const ja_backup_drafts_validate = /** @type {(inputs: Backup_Drafts_ValidateInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`今すぐ検証（${i?.count} 件）`)
};

const ko_backup_drafts_validate = /** @type {(inputs: Backup_Drafts_ValidateInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`지금 검증(${i?.count}개)`)
};

const fr_backup_drafts_validate = /** @type {(inputs: Backup_Drafts_ValidateInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Vérifier maintenant (${i?.count})`)
};

const de_backup_drafts_validate = /** @type {(inputs: Backup_Drafts_ValidateInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Jetzt überprüfen (${i?.count})`)
};

const es_backup_drafts_validate = /** @type {(inputs: Backup_Drafts_ValidateInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Validar ahora (${i?.count})`)
};

const ru_backup_drafts_validate = /** @type {(inputs: Backup_Drafts_ValidateInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Проверить сейчас (${i?.count})`)
};

const pt_backup_drafts_validate = /** @type {(inputs: Backup_Drafts_ValidateInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Validar agora (${i?.count})`)
};

const it_backup_drafts_validate = /** @type {(inputs: Backup_Drafts_ValidateInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Verifica ora (${i?.count})`)
};

const ar_backup_drafts_validate = /** @type {(inputs: Backup_Drafts_ValidateInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`تحقّق الآن (${i?.count})`)
};

/**
* | output |
* | --- |
* | "Validate now ({count})" |
*
* @param {Backup_Drafts_ValidateInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const backup_drafts_validate = /** @type {((inputs: Backup_Drafts_ValidateInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Backup_Drafts_ValidateInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_backup_drafts_validate(inputs)
	if (locale === "zh-TW") return zh_tw2_backup_drafts_validate(inputs)
	if (locale === "en") return en_backup_drafts_validate(inputs)
	if (locale === "ja") return ja_backup_drafts_validate(inputs)
	if (locale === "ko") return ko_backup_drafts_validate(inputs)
	if (locale === "fr") return fr_backup_drafts_validate(inputs)
	if (locale === "de") return de_backup_drafts_validate(inputs)
	if (locale === "es") return es_backup_drafts_validate(inputs)
	if (locale === "ru") return ru_backup_drafts_validate(inputs)
	if (locale === "pt") return pt_backup_drafts_validate(inputs)
	if (locale === "it") return it_backup_drafts_validate(inputs)
	return ar_backup_drafts_validate(inputs)
});