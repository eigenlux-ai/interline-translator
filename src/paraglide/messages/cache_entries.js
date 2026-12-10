/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{ count: NonNullable<unknown> }} Cache_EntriesInputs */

const zh_cache_entries = /** @type {(inputs: Cache_EntriesInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.count} 条`)
};

const zh_tw2_cache_entries = /** @type {(inputs: Cache_EntriesInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.count} 筆`)
};

const en_cache_entries = /** @type {(inputs: Cache_EntriesInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Entries: ${i?.count}`)
};

const ja_cache_entries = /** @type {(inputs: Cache_EntriesInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.count} 件`)
};

const ko_cache_entries = /** @type {(inputs: Cache_EntriesInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.count}개`)
};

const fr_cache_entries = /** @type {(inputs: Cache_EntriesInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Entrées : ${i?.count}`)
};

const de_cache_entries = /** @type {(inputs: Cache_EntriesInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Einträge: ${i?.count}`)
};

const es_cache_entries = /** @type {(inputs: Cache_EntriesInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Entradas: ${i?.count}`)
};

const ru_cache_entries = /** @type {(inputs: Cache_EntriesInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Записей: ${i?.count}`)
};

const pt_cache_entries = /** @type {(inputs: Cache_EntriesInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Entradas: ${i?.count}`)
};

const it_cache_entries = /** @type {(inputs: Cache_EntriesInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Voci: ${i?.count}`)
};

const ar_cache_entries = /** @type {(inputs: Cache_EntriesInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`العناصر: ${i?.count}`)
};

/**
* | output |
* | --- |
* | "Entries: {count}" |
*
* @param {Cache_EntriesInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_entries = /** @type {((inputs: Cache_EntriesInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_EntriesInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_entries(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_entries(inputs)
	if (locale === "en") return en_cache_entries(inputs)
	if (locale === "ja") return ja_cache_entries(inputs)
	if (locale === "ko") return ko_cache_entries(inputs)
	if (locale === "fr") return fr_cache_entries(inputs)
	if (locale === "de") return de_cache_entries(inputs)
	if (locale === "es") return es_cache_entries(inputs)
	if (locale === "ru") return ru_cache_entries(inputs)
	if (locale === "pt") return pt_cache_entries(inputs)
	if (locale === "it") return it_cache_entries(inputs)
	return ar_cache_entries(inputs)
});