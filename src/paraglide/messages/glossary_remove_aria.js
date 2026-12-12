/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{ term: NonNullable<unknown> }} Glossary_Remove_AriaInputs */

const zh_glossary_remove_aria = /** @type {(inputs: Glossary_Remove_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`移除术语“${i?.term}”`)
};

const zh_tw2_glossary_remove_aria = /** @type {(inputs: Glossary_Remove_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`移除術語「${i?.term}」`)
};

const en_glossary_remove_aria = /** @type {(inputs: Glossary_Remove_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Remove term “${i?.term}”`)
};

const ja_glossary_remove_aria = /** @type {(inputs: Glossary_Remove_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`用語「${i?.term}」を削除`)
};

const ko_glossary_remove_aria = /** @type {(inputs: Glossary_Remove_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`용어 ‘${i?.term}’ 제거`)
};

const fr_glossary_remove_aria = /** @type {(inputs: Glossary_Remove_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Retirer le terme « ${i?.term} »`)
};

const de_glossary_remove_aria = /** @type {(inputs: Glossary_Remove_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Begriff „${i?.term}“ entfernen`)
};

const es_glossary_remove_aria = /** @type {(inputs: Glossary_Remove_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Quitar el término «${i?.term}»`)
};

const ru_glossary_remove_aria = /** @type {(inputs: Glossary_Remove_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Убрать термин «${i?.term}»`)
};

const pt_glossary_remove_aria = /** @type {(inputs: Glossary_Remove_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Remover o termo “${i?.term}”`)
};

const it_glossary_remove_aria = /** @type {(inputs: Glossary_Remove_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Rimuovi il termine «${i?.term}»`)
};

const ar_glossary_remove_aria = /** @type {(inputs: Glossary_Remove_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`إزالة المصطلح «${i?.term}»`)
};

/**
* | output |
* | --- |
* | "Remove term “{term}”" |
*
* @param {Glossary_Remove_AriaInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const glossary_remove_aria = /** @type {((inputs: Glossary_Remove_AriaInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Glossary_Remove_AriaInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_glossary_remove_aria(inputs)
	if (locale === "zh-TW") return zh_tw2_glossary_remove_aria(inputs)
	if (locale === "en") return en_glossary_remove_aria(inputs)
	if (locale === "ja") return ja_glossary_remove_aria(inputs)
	if (locale === "ko") return ko_glossary_remove_aria(inputs)
	if (locale === "fr") return fr_glossary_remove_aria(inputs)
	if (locale === "de") return de_glossary_remove_aria(inputs)
	if (locale === "es") return es_glossary_remove_aria(inputs)
	if (locale === "ru") return ru_glossary_remove_aria(inputs)
	if (locale === "pt") return pt_glossary_remove_aria(inputs)
	if (locale === "it") return it_glossary_remove_aria(inputs)
	return ar_glossary_remove_aria(inputs)
});