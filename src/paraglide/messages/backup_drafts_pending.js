/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{ count: NonNullable<unknown> }} Backup_Drafts_PendingInputs */

const zh_backup_drafts_pending = /** @type {(inputs: Backup_Drafts_PendingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`已导入 ${i?.count} 个需要验证的引擎。`)
};

const zh_tw2_backup_drafts_pending = /** @type {(inputs: Backup_Drafts_PendingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`已匯入 ${i?.count} 個需要驗證的引擎。`)
};

const en_backup_drafts_pending = /** @type {(inputs: Backup_Drafts_PendingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.count} imported engines need validation.`)
};

const ja_backup_drafts_pending = /** @type {(inputs: Backup_Drafts_PendingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`インポートしたエンジンのうち ${i?.count} 件の検証が必要です。`)
};

const ko_backup_drafts_pending = /** @type {(inputs: Backup_Drafts_PendingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`가져온 엔진 ${i?.count}개를 검증해야 합니다.`)
};

const fr_backup_drafts_pending = /** @type {(inputs: Backup_Drafts_PendingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.count} moteurs importés doivent être vérifiés.`)
};

const de_backup_drafts_pending = /** @type {(inputs: Backup_Drafts_PendingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.count} importierte Engines müssen überprüft werden.`)
};

const es_backup_drafts_pending = /** @type {(inputs: Backup_Drafts_PendingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Hay ${i?.count} motores importados que necesitan validación.`)
};

const ru_backup_drafts_pending = /** @type {(inputs: Backup_Drafts_PendingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Импортированных движков, требующих проверки: ${i?.count}.`)
};

const pt_backup_drafts_pending = /** @type {(inputs: Backup_Drafts_PendingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.count} mecanismos importados precisam de validação.`)
};

const it_backup_drafts_pending = /** @type {(inputs: Backup_Drafts_PendingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.count} motori importati devono essere verificati.`)
};

const ar_backup_drafts_pending = /** @type {(inputs: Backup_Drafts_PendingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`عدد المحرّكات المستوردة التي تحتاج إلى تحقق: ${i?.count}.`)
};

/**
* | output |
* | --- |
* | "{count} imported engines need validation." |
*
* @param {Backup_Drafts_PendingInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const backup_drafts_pending = /** @type {((inputs: Backup_Drafts_PendingInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Backup_Drafts_PendingInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_backup_drafts_pending(inputs)
	if (locale === "zh-TW") return zh_tw2_backup_drafts_pending(inputs)
	if (locale === "en") return en_backup_drafts_pending(inputs)
	if (locale === "ja") return ja_backup_drafts_pending(inputs)
	if (locale === "ko") return ko_backup_drafts_pending(inputs)
	if (locale === "fr") return fr_backup_drafts_pending(inputs)
	if (locale === "de") return de_backup_drafts_pending(inputs)
	if (locale === "es") return es_backup_drafts_pending(inputs)
	if (locale === "ru") return ru_backup_drafts_pending(inputs)
	if (locale === "pt") return pt_backup_drafts_pending(inputs)
	if (locale === "it") return it_backup_drafts_pending(inputs)
	return ar_backup_drafts_pending(inputs)
});