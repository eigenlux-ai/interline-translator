/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Sel_Translation_CompleteInputs */

const zh_sel_translation_complete = /** @type {(inputs: Sel_Translation_CompleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`翻译完成`)
};

const zh_tw2_sel_translation_complete = /** @type {(inputs: Sel_Translation_CompleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`翻譯完成`)
};

const en_sel_translation_complete = /** @type {(inputs: Sel_Translation_CompleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Translation complete`)
};

const ja_sel_translation_complete = /** @type {(inputs: Sel_Translation_CompleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`翻訳が完了しました`)
};

const ko_sel_translation_complete = /** @type {(inputs: Sel_Translation_CompleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`번역이 완료되었습니다`)
};

const fr_sel_translation_complete = /** @type {(inputs: Sel_Translation_CompleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Traduction terminée`)
};

const de_sel_translation_complete = /** @type {(inputs: Sel_Translation_CompleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Übersetzung abgeschlossen`)
};

const es_sel_translation_complete = /** @type {(inputs: Sel_Translation_CompleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Traducción completada`)
};

const ru_sel_translation_complete = /** @type {(inputs: Sel_Translation_CompleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Перевод завершён`)
};

const pt_sel_translation_complete = /** @type {(inputs: Sel_Translation_CompleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tradução concluída`)
};

const it_sel_translation_complete = /** @type {(inputs: Sel_Translation_CompleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Traduzione completata`)
};

const ar_sel_translation_complete = /** @type {(inputs: Sel_Translation_CompleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`اكتملت الترجمة`)
};

/**
* | output |
* | --- |
* | "Translation complete" |
*
* @param {Sel_Translation_CompleteInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const sel_translation_complete = /** @type {((inputs?: Sel_Translation_CompleteInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Sel_Translation_CompleteInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_sel_translation_complete(inputs)
	if (locale === "zh-TW") return zh_tw2_sel_translation_complete(inputs)
	if (locale === "en") return en_sel_translation_complete(inputs)
	if (locale === "ja") return ja_sel_translation_complete(inputs)
	if (locale === "ko") return ko_sel_translation_complete(inputs)
	if (locale === "fr") return fr_sel_translation_complete(inputs)
	if (locale === "de") return de_sel_translation_complete(inputs)
	if (locale === "es") return es_sel_translation_complete(inputs)
	if (locale === "ru") return ru_sel_translation_complete(inputs)
	if (locale === "pt") return pt_sel_translation_complete(inputs)
	if (locale === "it") return it_sel_translation_complete(inputs)
	return ar_sel_translation_complete(inputs)
});