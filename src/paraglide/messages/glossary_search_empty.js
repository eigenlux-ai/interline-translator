/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{ query: NonNullable<unknown> }} Glossary_Search_EmptyInputs */

const zh_glossary_search_empty = /** @type {(inputs: Glossary_Search_EmptyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`没有匹配“${i?.query}”的术语。`)
};

const zh_tw2_glossary_search_empty = /** @type {(inputs: Glossary_Search_EmptyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`沒有符合「${i?.query}」的術語。`)
};

const en_glossary_search_empty = /** @type {(inputs: Glossary_Search_EmptyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`No terms match “${i?.query}”.`)
};

const ja_glossary_search_empty = /** @type {(inputs: Glossary_Search_EmptyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`「${i?.query}」に一致する用語はありません。`)
};

const ko_glossary_search_empty = /** @type {(inputs: Glossary_Search_EmptyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`‘${i?.query}’에 해당하는 용어가 없습니다.`)
};

const fr_glossary_search_empty = /** @type {(inputs: Glossary_Search_EmptyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Aucun terme ne correspond à « ${i?.query} ».`)
};

const de_glossary_search_empty = /** @type {(inputs: Glossary_Search_EmptyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Keine Begriffe für „${i?.query}“ gefunden.`)
};

const es_glossary_search_empty = /** @type {(inputs: Glossary_Search_EmptyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Ningún término coincide con «${i?.query}».`)
};

const ru_glossary_search_empty = /** @type {(inputs: Glossary_Search_EmptyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Нет терминов по запросу «${i?.query}».`)
};

const pt_glossary_search_empty = /** @type {(inputs: Glossary_Search_EmptyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Nenhum termo corresponde a “${i?.query}”.`)
};

const it_glossary_search_empty = /** @type {(inputs: Glossary_Search_EmptyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Nessun termine corrisponde a «${i?.query}».`)
};

const ar_glossary_search_empty = /** @type {(inputs: Glossary_Search_EmptyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`لا توجد مصطلحات تطابق «${i?.query}».`)
};

/**
* | output |
* | --- |
* | "No terms match “{query}”." |
*
* @param {Glossary_Search_EmptyInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const glossary_search_empty = /** @type {((inputs: Glossary_Search_EmptyInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Glossary_Search_EmptyInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_glossary_search_empty(inputs)
	if (locale === "zh-TW") return zh_tw2_glossary_search_empty(inputs)
	if (locale === "en") return en_glossary_search_empty(inputs)
	if (locale === "ja") return ja_glossary_search_empty(inputs)
	if (locale === "ko") return ko_glossary_search_empty(inputs)
	if (locale === "fr") return fr_glossary_search_empty(inputs)
	if (locale === "de") return de_glossary_search_empty(inputs)
	if (locale === "es") return es_glossary_search_empty(inputs)
	if (locale === "ru") return ru_glossary_search_empty(inputs)
	if (locale === "pt") return pt_glossary_search_empty(inputs)
	if (locale === "it") return it_glossary_search_empty(inputs)
	return ar_glossary_search_empty(inputs)
});