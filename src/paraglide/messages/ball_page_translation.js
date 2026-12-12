/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Ball_Page_TranslationInputs */

const zh_ball_page_translation = /** @type {(inputs: Ball_Page_TranslationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`网页翻译`)
};

const zh_tw2_ball_page_translation = /** @type {(inputs: Ball_Page_TranslationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`網頁翻譯`)
};

const en_ball_page_translation = /** @type {(inputs: Ball_Page_TranslationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Page translation`)
};

const ja_ball_page_translation = /** @type {(inputs: Ball_Page_TranslationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`ページ翻訳`)
};

const ko_ball_page_translation = /** @type {(inputs: Ball_Page_TranslationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`페이지 번역`)
};

const fr_ball_page_translation = /** @type {(inputs: Ball_Page_TranslationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Traduction de la page`)
};

const de_ball_page_translation = /** @type {(inputs: Ball_Page_TranslationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Seitenübersetzung`)
};

const es_ball_page_translation = /** @type {(inputs: Ball_Page_TranslationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Traducción de la página`)
};

const ru_ball_page_translation = /** @type {(inputs: Ball_Page_TranslationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Перевод страницы`)
};

const pt_ball_page_translation = /** @type {(inputs: Ball_Page_TranslationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tradução da página`)
};

const it_ball_page_translation = /** @type {(inputs: Ball_Page_TranslationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Traduzione della pagina`)
};

const ar_ball_page_translation = /** @type {(inputs: Ball_Page_TranslationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`ترجمة الصفحة`)
};

/**
* | output |
* | --- |
* | "Page translation" |
*
* @param {Ball_Page_TranslationInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const ball_page_translation = /** @type {((inputs?: Ball_Page_TranslationInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Ball_Page_TranslationInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_ball_page_translation(inputs)
	if (locale === "zh-TW") return zh_tw2_ball_page_translation(inputs)
	if (locale === "en") return en_ball_page_translation(inputs)
	if (locale === "ja") return ja_ball_page_translation(inputs)
	if (locale === "ko") return ko_ball_page_translation(inputs)
	if (locale === "fr") return fr_ball_page_translation(inputs)
	if (locale === "de") return de_ball_page_translation(inputs)
	if (locale === "es") return es_ball_page_translation(inputs)
	if (locale === "ru") return ru_ball_page_translation(inputs)
	if (locale === "pt") return pt_ball_page_translation(inputs)
	if (locale === "it") return it_ball_page_translation(inputs)
	return ar_ball_page_translation(inputs)
});