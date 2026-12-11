/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Glossary_Search_LabelInputs */

const zh_glossary_search_label = /** @type {(inputs: Glossary_Search_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`搜索`)
};

const zh_tw2_glossary_search_label = /** @type {(inputs: Glossary_Search_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`搜尋`)
};

const en_glossary_search_label = /** @type {(inputs: Glossary_Search_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Search`)
};

const ja_glossary_search_label = /** @type {(inputs: Glossary_Search_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`検索`)
};

const ko_glossary_search_label = /** @type {(inputs: Glossary_Search_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`검색`)
};

const fr_glossary_search_label = /** @type {(inputs: Glossary_Search_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Recherche`)
};

const de_glossary_search_label = /** @type {(inputs: Glossary_Search_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Suche`)
};

const es_glossary_search_label = /** @type {(inputs: Glossary_Search_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Buscar`)
};

const ru_glossary_search_label = /** @type {(inputs: Glossary_Search_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Поиск`)
};

const pt_glossary_search_label = /** @type {(inputs: Glossary_Search_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pesquisar`)
};

const it_glossary_search_label = /** @type {(inputs: Glossary_Search_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cerca`)
};

const ar_glossary_search_label = /** @type {(inputs: Glossary_Search_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`بحث`)
};

/**
* | output |
* | --- |
* | "Search" |
*
* @param {Glossary_Search_LabelInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const glossary_search_label = /** @type {((inputs?: Glossary_Search_LabelInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Glossary_Search_LabelInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_glossary_search_label(inputs)
	if (locale === "zh-TW") return zh_tw2_glossary_search_label(inputs)
	if (locale === "en") return en_glossary_search_label(inputs)
	if (locale === "ja") return ja_glossary_search_label(inputs)
	if (locale === "ko") return ko_glossary_search_label(inputs)
	if (locale === "fr") return fr_glossary_search_label(inputs)
	if (locale === "de") return de_glossary_search_label(inputs)
	if (locale === "es") return es_glossary_search_label(inputs)
	if (locale === "ru") return ru_glossary_search_label(inputs)
	if (locale === "pt") return pt_glossary_search_label(inputs)
	if (locale === "it") return it_glossary_search_label(inputs)
	return ar_glossary_search_label(inputs)
});