/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Backup_Drafts_DoneInputs */

const zh_backup_drafts_done = /** @type {(inputs: Backup_Drafts_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`导入的引擎均已验证。`)
};

const zh_tw2_backup_drafts_done = /** @type {(inputs: Backup_Drafts_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`匯入的引擎皆已驗證。`)
};

const en_backup_drafts_done = /** @type {(inputs: Backup_Drafts_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`All imported engines are validated.`)
};

const ja_backup_drafts_done = /** @type {(inputs: Backup_Drafts_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`インポートしたエンジンはすべて検証済みです。`)
};

const ko_backup_drafts_done = /** @type {(inputs: Backup_Drafts_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`가져온 엔진이 모두 검증되었습니다.`)
};

const fr_backup_drafts_done = /** @type {(inputs: Backup_Drafts_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tous les moteurs importés sont vérifiés.`)
};

const de_backup_drafts_done = /** @type {(inputs: Backup_Drafts_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Alle importierten Engines sind überprüft.`)
};

const es_backup_drafts_done = /** @type {(inputs: Backup_Drafts_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Todos los motores importados están validados.`)
};

const ru_backup_drafts_done = /** @type {(inputs: Backup_Drafts_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Все импортированные движки проверены.`)
};

const pt_backup_drafts_done = /** @type {(inputs: Backup_Drafts_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Todos os mecanismos importados foram validados.`)
};

const it_backup_drafts_done = /** @type {(inputs: Backup_Drafts_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tutti i motori importati sono verificati.`)
};

const ar_backup_drafts_done = /** @type {(inputs: Backup_Drafts_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`تم التحقق من جميع المحرّكات المستوردة.`)
};

/**
* | output |
* | --- |
* | "All imported engines are validated." |
*
* @param {Backup_Drafts_DoneInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const backup_drafts_done = /** @type {((inputs?: Backup_Drafts_DoneInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Backup_Drafts_DoneInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_backup_drafts_done(inputs)
	if (locale === "zh-TW") return zh_tw2_backup_drafts_done(inputs)
	if (locale === "en") return en_backup_drafts_done(inputs)
	if (locale === "ja") return ja_backup_drafts_done(inputs)
	if (locale === "ko") return ko_backup_drafts_done(inputs)
	if (locale === "fr") return fr_backup_drafts_done(inputs)
	if (locale === "de") return de_backup_drafts_done(inputs)
	if (locale === "es") return es_backup_drafts_done(inputs)
	if (locale === "ru") return ru_backup_drafts_done(inputs)
	if (locale === "pt") return pt_backup_drafts_done(inputs)
	if (locale === "it") return it_backup_drafts_done(inputs)
	return ar_backup_drafts_done(inputs)
});