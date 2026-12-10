/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{ count: NonNullable<unknown> }} Cache_Confirm_CountInputs */

const zh_cache_confirm_count = /** @type {(inputs: Cache_Confirm_CountInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`将删除：${i?.count} 条`)
};

const zh_tw2_cache_confirm_count = /** @type {(inputs: Cache_Confirm_CountInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`將刪除：${i?.count} 筆`)
};

const en_cache_confirm_count = /** @type {(inputs: Cache_Confirm_CountInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Entries to delete: ${i?.count}`)
};

const ja_cache_confirm_count = /** @type {(inputs: Cache_Confirm_CountInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`削除される件数：${i?.count} 件`)
};

const ko_cache_confirm_count = /** @type {(inputs: Cache_Confirm_CountInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`삭제할 항목: ${i?.count}개`)
};

const fr_cache_confirm_count = /** @type {(inputs: Cache_Confirm_CountInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Entrées à supprimer : ${i?.count}`)
};

const de_cache_confirm_count = /** @type {(inputs: Cache_Confirm_CountInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Zu löschende Einträge: ${i?.count}`)
};

const es_cache_confirm_count = /** @type {(inputs: Cache_Confirm_CountInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Entradas que se borrarán: ${i?.count}`)
};

const ru_cache_confirm_count = /** @type {(inputs: Cache_Confirm_CountInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Будет удалено записей: ${i?.count}`)
};

const pt_cache_confirm_count = /** @type {(inputs: Cache_Confirm_CountInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Entradas a eliminar: ${i?.count}`)
};

const it_cache_confirm_count = /** @type {(inputs: Cache_Confirm_CountInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Voci da eliminare: ${i?.count}`)
};

const ar_cache_confirm_count = /** @type {(inputs: Cache_Confirm_CountInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`العناصر التي ستُحذف: ${i?.count}`)
};

/**
* | output |
* | --- |
* | "Entries to delete: {count}" |
*
* @param {Cache_Confirm_CountInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_confirm_count = /** @type {((inputs: Cache_Confirm_CountInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_Confirm_CountInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_confirm_count(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_confirm_count(inputs)
	if (locale === "en") return en_cache_confirm_count(inputs)
	if (locale === "ja") return ja_cache_confirm_count(inputs)
	if (locale === "ko") return ko_cache_confirm_count(inputs)
	if (locale === "fr") return fr_cache_confirm_count(inputs)
	if (locale === "de") return de_cache_confirm_count(inputs)
	if (locale === "es") return es_cache_confirm_count(inputs)
	if (locale === "ru") return ru_cache_confirm_count(inputs)
	if (locale === "pt") return pt_cache_confirm_count(inputs)
	if (locale === "it") return it_cache_confirm_count(inputs)
	return ar_cache_confirm_count(inputs)
});