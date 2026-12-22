/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{ count: NonNullable<unknown> }} Backup_Import_Loss_CountInputs */

const zh_backup_import_loss_count = /** @type {(inputs: Backup_Import_Loss_CountInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`将丢失已保存凭据的引擎：${i?.count}`)
};

const zh_tw2_backup_import_loss_count = /** @type {(inputs: Backup_Import_Loss_CountInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`將遺失已儲存憑證的引擎：${i?.count}`)
};

const en_backup_import_loss_count = /** @type {(inputs: Backup_Import_Loss_CountInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Engines losing saved credentials: ${i?.count}`)
};

const ja_backup_import_loss_count = /** @type {(inputs: Backup_Import_Loss_CountInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`保存済みの認証情報が失われるエンジン：${i?.count}`)
};

const ko_backup_import_loss_count = /** @type {(inputs: Backup_Import_Loss_CountInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`저장된 인증 정보가 삭제되는 엔진: ${i?.count}`)
};

const fr_backup_import_loss_count = /** @type {(inputs: Backup_Import_Loss_CountInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Moteurs perdant des identifiants enregistrés : ${i?.count}`)
};

const de_backup_import_loss_count = /** @type {(inputs: Backup_Import_Loss_CountInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Engines, die gespeicherte Zugangsdaten verlieren: ${i?.count}`)
};

const es_backup_import_loss_count = /** @type {(inputs: Backup_Import_Loss_CountInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Motores que perderán credenciales guardadas: ${i?.count}`)
};

const ru_backup_import_loss_count = /** @type {(inputs: Backup_Import_Loss_CountInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Движков, которые потеряют сохранённые учётные данные: ${i?.count}`)
};

const pt_backup_import_loss_count = /** @type {(inputs: Backup_Import_Loss_CountInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Mecanismos que perderão credenciais salvas: ${i?.count}`)
};

const it_backup_import_loss_count = /** @type {(inputs: Backup_Import_Loss_CountInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Motori che perderanno credenziali salvate: ${i?.count}`)
};

const ar_backup_import_loss_count = /** @type {(inputs: Backup_Import_Loss_CountInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`المحرّكات التي ستفقد بيانات الاعتماد المحفوظة: ${i?.count}`)
};

/**
* | output |
* | --- |
* | "Engines losing saved credentials: {count}" |
*
* @param {Backup_Import_Loss_CountInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const backup_import_loss_count = /** @type {((inputs: Backup_Import_Loss_CountInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Backup_Import_Loss_CountInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_backup_import_loss_count(inputs)
	if (locale === "zh-TW") return zh_tw2_backup_import_loss_count(inputs)
	if (locale === "en") return en_backup_import_loss_count(inputs)
	if (locale === "ja") return ja_backup_import_loss_count(inputs)
	if (locale === "ko") return ko_backup_import_loss_count(inputs)
	if (locale === "fr") return fr_backup_import_loss_count(inputs)
	if (locale === "de") return de_backup_import_loss_count(inputs)
	if (locale === "es") return es_backup_import_loss_count(inputs)
	if (locale === "ru") return ru_backup_import_loss_count(inputs)
	if (locale === "pt") return pt_backup_import_loss_count(inputs)
	if (locale === "it") return it_backup_import_loss_count(inputs)
	return ar_backup_import_loss_count(inputs)
});