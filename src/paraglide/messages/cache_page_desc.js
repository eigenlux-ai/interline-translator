/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_Page_DescInputs */

const zh_cache_page_desc = /** @type {(inputs: Cache_Page_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`整页、划词与输入框翻译的结果。`)
};

const zh_tw2_cache_page_desc = /** @type {(inputs: Cache_Page_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`整頁、選取文字與輸入框翻譯的結果。`)
};

const en_cache_page_desc = /** @type {(inputs: Cache_Page_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Results from page, selection, and input translation.`)
};

const ja_cache_page_desc = /** @type {(inputs: Cache_Page_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`ページ・選択・入力欄の翻訳結果。`)
};

const ko_cache_page_desc = /** @type {(inputs: Cache_Page_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`페이지·선택·입력창 번역 결과.`)
};

const fr_cache_page_desc = /** @type {(inputs: Cache_Page_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Résultats des traductions de page, de sélection et de saisie.`)
};

const de_cache_page_desc = /** @type {(inputs: Cache_Page_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ergebnisse der Seiten-, Auswahl- und Eingabeübersetzung.`)
};

const es_cache_page_desc = /** @type {(inputs: Cache_Page_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Resultados de la traducción de páginas, selecciones y campos de texto.`)
};

const ru_cache_page_desc = /** @type {(inputs: Cache_Page_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Результаты перевода страниц, выделения и полей ввода.`)
};

const pt_cache_page_desc = /** @type {(inputs: Cache_Page_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Resultados da tradução de páginas, seleções e campos de texto.`)
};

const it_cache_page_desc = /** @type {(inputs: Cache_Page_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Risultati delle traduzioni di pagine, selezioni e campi di testo.`)
};

const ar_cache_page_desc = /** @type {(inputs: Cache_Page_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`نتائج ترجمة الصفحات والنص المحدد وحقول الإدخال.`)
};

/**
* | output |
* | --- |
* | "Results from page, selection, and input translation." |
*
* @param {Cache_Page_DescInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_page_desc = /** @type {((inputs?: Cache_Page_DescInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_Page_DescInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_page_desc(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_page_desc(inputs)
	if (locale === "en") return en_cache_page_desc(inputs)
	if (locale === "ja") return ja_cache_page_desc(inputs)
	if (locale === "ko") return ko_cache_page_desc(inputs)
	if (locale === "fr") return fr_cache_page_desc(inputs)
	if (locale === "de") return de_cache_page_desc(inputs)
	if (locale === "es") return es_cache_page_desc(inputs)
	if (locale === "ru") return ru_cache_page_desc(inputs)
	if (locale === "pt") return pt_cache_page_desc(inputs)
	if (locale === "it") return it_cache_page_desc(inputs)
	return ar_cache_page_desc(inputs)
});