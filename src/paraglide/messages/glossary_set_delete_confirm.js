/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{ name: NonNullable<unknown>, count: NonNullable<unknown> }} Glossary_Set_Delete_ConfirmInputs */

const zh_glossary_set_delete_confirm = /** @type {(inputs: Glossary_Set_Delete_ConfirmInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`删除术语集“${i?.name}”及其全部 ${i?.count} 个条目？`)
};

const zh_tw2_glossary_set_delete_confirm = /** @type {(inputs: Glossary_Set_Delete_ConfirmInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`刪除術語集「${i?.name}」及其中全部 ${i?.count} 筆條目？`)
};

const en_glossary_set_delete_confirm = /** @type {(inputs: Glossary_Set_Delete_ConfirmInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Delete “${i?.name}” and all its entries? Entries to delete: ${i?.count}.`)
};

const ja_glossary_set_delete_confirm = /** @type {(inputs: Glossary_Set_Delete_ConfirmInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`用語集「${i?.name}」と全 ${i?.count} 件の項目を削除しますか？`)
};

const ko_glossary_set_delete_confirm = /** @type {(inputs: Glossary_Set_Delete_ConfirmInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`용어집 ‘${i?.name}’과 항목 ${i?.count}개를 모두 삭제할까요?`)
};

const fr_glossary_set_delete_confirm = /** @type {(inputs: Glossary_Set_Delete_ConfirmInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Supprimer le glossaire « ${i?.name} » et toutes ses entrées ? Entrées à supprimer : ${i?.count}.`)
};

const de_glossary_set_delete_confirm = /** @type {(inputs: Glossary_Set_Delete_ConfirmInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Glossar „${i?.name}“ mit allen Einträgen löschen? Anzahl: ${i?.count}.`)
};

const es_glossary_set_delete_confirm = /** @type {(inputs: Glossary_Set_Delete_ConfirmInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`¿Eliminar «${i?.name}» y todas sus entradas? Entradas que se eliminarán: ${i?.count}.`)
};

const ru_glossary_set_delete_confirm = /** @type {(inputs: Glossary_Set_Delete_ConfirmInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Удалить глоссарий «${i?.name}» со всеми записями? Количество записей: ${i?.count}.`)
};

const pt_glossary_set_delete_confirm = /** @type {(inputs: Glossary_Set_Delete_ConfirmInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Excluir “${i?.name}” e todas as suas entradas? Total de entradas: ${i?.count}.`)
};

const it_glossary_set_delete_confirm = /** @type {(inputs: Glossary_Set_Delete_ConfirmInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Eliminare «${i?.name}» e tutte le sue voci? Voci da eliminare: ${i?.count}.`)
};

const ar_glossary_set_delete_confirm = /** @type {(inputs: Glossary_Set_Delete_ConfirmInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`هل تريد حذف المسرد «${i?.name}» وجميع مدخلاته؟ عدد المدخلات: ${i?.count}.`)
};

/**
* | output |
* | --- |
* | "Delete “{name}” and all its entries? Entries to delete: {count}." |
*
* @param {Glossary_Set_Delete_ConfirmInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const glossary_set_delete_confirm = /** @type {((inputs: Glossary_Set_Delete_ConfirmInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Glossary_Set_Delete_ConfirmInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_glossary_set_delete_confirm(inputs)
	if (locale === "zh-TW") return zh_tw2_glossary_set_delete_confirm(inputs)
	if (locale === "en") return en_glossary_set_delete_confirm(inputs)
	if (locale === "ja") return ja_glossary_set_delete_confirm(inputs)
	if (locale === "ko") return ko_glossary_set_delete_confirm(inputs)
	if (locale === "fr") return fr_glossary_set_delete_confirm(inputs)
	if (locale === "de") return de_glossary_set_delete_confirm(inputs)
	if (locale === "es") return es_glossary_set_delete_confirm(inputs)
	if (locale === "ru") return ru_glossary_set_delete_confirm(inputs)
	if (locale === "pt") return pt_glossary_set_delete_confirm(inputs)
	if (locale === "it") return it_glossary_set_delete_confirm(inputs)
	return ar_glossary_set_delete_confirm(inputs)
});