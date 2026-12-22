/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Backup_Import_Loss_ConfirmInputs */

const zh_backup_import_loss_confirm = /** @type {(inputs: Backup_Import_Loss_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`确认清除并导入`)
};

const zh_tw2_backup_import_loss_confirm = /** @type {(inputs: Backup_Import_Loss_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`確認清除並匯入`)
};

const en_backup_import_loss_confirm = /** @type {(inputs: Backup_Import_Loss_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Yes, remove and import`)
};

const ja_backup_import_loss_confirm = /** @type {(inputs: Backup_Import_Loss_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`削除して読み込む`)
};

const ko_backup_import_loss_confirm = /** @type {(inputs: Backup_Import_Loss_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`삭제하고 가져오기`)
};

const fr_backup_import_loss_confirm = /** @type {(inputs: Backup_Import_Loss_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Oui, supprimer et importer`)
};

const de_backup_import_loss_confirm = /** @type {(inputs: Backup_Import_Loss_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ja, löschen und importieren`)
};

const es_backup_import_loss_confirm = /** @type {(inputs: Backup_Import_Loss_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sí, eliminar e importar`)
};

const ru_backup_import_loss_confirm = /** @type {(inputs: Backup_Import_Loss_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Да, удалить и импортировать`)
};

const pt_backup_import_loss_confirm = /** @type {(inputs: Backup_Import_Loss_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sim, excluir e importar`)
};

const it_backup_import_loss_confirm = /** @type {(inputs: Backup_Import_Loss_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sì, elimina e importa`)
};

const ar_backup_import_loss_confirm = /** @type {(inputs: Backup_Import_Loss_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`نعم، حذف واستيراد`)
};

/**
* | output |
* | --- |
* | "Yes, remove and import" |
*
* @param {Backup_Import_Loss_ConfirmInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const backup_import_loss_confirm = /** @type {((inputs?: Backup_Import_Loss_ConfirmInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Backup_Import_Loss_ConfirmInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_backup_import_loss_confirm(inputs)
	if (locale === "zh-TW") return zh_tw2_backup_import_loss_confirm(inputs)
	if (locale === "en") return en_backup_import_loss_confirm(inputs)
	if (locale === "ja") return ja_backup_import_loss_confirm(inputs)
	if (locale === "ko") return ko_backup_import_loss_confirm(inputs)
	if (locale === "fr") return fr_backup_import_loss_confirm(inputs)
	if (locale === "de") return de_backup_import_loss_confirm(inputs)
	if (locale === "es") return es_backup_import_loss_confirm(inputs)
	if (locale === "ru") return ru_backup_import_loss_confirm(inputs)
	if (locale === "pt") return pt_backup_import_loss_confirm(inputs)
	if (locale === "it") return it_backup_import_loss_confirm(inputs)
	return ar_backup_import_loss_confirm(inputs)
});