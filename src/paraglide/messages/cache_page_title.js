/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_Page_TitleInputs */

const zh_cache_page_title = /** @type {(inputs: Cache_Page_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`网页翻译`)
};

const zh_tw2_cache_page_title = /** @type {(inputs: Cache_Page_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`網頁翻譯`)
};

const en_cache_page_title = /** @type {(inputs: Cache_Page_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Web pages`)
};

const ja_cache_page_title = /** @type {(inputs: Cache_Page_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`ウェブページ`)
};

const ko_cache_page_title = /** @type {(inputs: Cache_Page_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`웹페이지`)
};

const fr_cache_page_title = /** @type {(inputs: Cache_Page_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pages web`)
};

const de_cache_page_title = /** @type {(inputs: Cache_Page_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Webseiten`)
};

const es_cache_page_title = /** @type {(inputs: Cache_Page_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Páginas web`)
};

const ru_cache_page_title = /** @type {(inputs: Cache_Page_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Веб-страницы`)
};

const pt_cache_page_title = /** @type {(inputs: Cache_Page_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Páginas web`)
};

const it_cache_page_title = /** @type {(inputs: Cache_Page_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pagine web`)
};

const ar_cache_page_title = /** @type {(inputs: Cache_Page_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`صفحات الويب`)
};

/**
* | output |
* | --- |
* | "Web pages" |
*
* @param {Cache_Page_TitleInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_page_title = /** @type {((inputs?: Cache_Page_TitleInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_Page_TitleInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_page_title(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_page_title(inputs)
	if (locale === "en") return en_cache_page_title(inputs)
	if (locale === "ja") return ja_cache_page_title(inputs)
	if (locale === "ko") return ko_cache_page_title(inputs)
	if (locale === "fr") return fr_cache_page_title(inputs)
	if (locale === "de") return de_cache_page_title(inputs)
	if (locale === "es") return es_cache_page_title(inputs)
	if (locale === "ru") return ru_cache_page_title(inputs)
	if (locale === "pt") return pt_cache_page_title(inputs)
	if (locale === "it") return it_cache_page_title(inputs)
	return ar_cache_page_title(inputs)
});