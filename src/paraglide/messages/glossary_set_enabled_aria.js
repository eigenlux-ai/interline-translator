/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{ name: NonNullable<unknown> }} Glossary_Set_Enabled_AriaInputs */

const zh_glossary_set_enabled_aria = /** @type {(inputs: Glossary_Set_Enabled_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`启用术语集“${i?.name}”`)
};

const zh_tw2_glossary_set_enabled_aria = /** @type {(inputs: Glossary_Set_Enabled_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`啟用術語集「${i?.name}」`)
};

const en_glossary_set_enabled_aria = /** @type {(inputs: Glossary_Set_Enabled_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Enable glossary “${i?.name}”`)
};

const ja_glossary_set_enabled_aria = /** @type {(inputs: Glossary_Set_Enabled_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`用語集「${i?.name}」を有効にする`)
};

const ko_glossary_set_enabled_aria = /** @type {(inputs: Glossary_Set_Enabled_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`용어집 ‘${i?.name}’ 사용`)
};

const fr_glossary_set_enabled_aria = /** @type {(inputs: Glossary_Set_Enabled_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Activer le glossaire « ${i?.name} »`)
};

const de_glossary_set_enabled_aria = /** @type {(inputs: Glossary_Set_Enabled_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Glossar „${i?.name}“ aktivieren`)
};

const es_glossary_set_enabled_aria = /** @type {(inputs: Glossary_Set_Enabled_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Activar el glosario «${i?.name}»`)
};

const ru_glossary_set_enabled_aria = /** @type {(inputs: Glossary_Set_Enabled_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Включить глоссарий «${i?.name}»`)
};

const pt_glossary_set_enabled_aria = /** @type {(inputs: Glossary_Set_Enabled_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Ativar o glossário “${i?.name}”`)
};

const it_glossary_set_enabled_aria = /** @type {(inputs: Glossary_Set_Enabled_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Abilita il glossario «${i?.name}»`)
};

const ar_glossary_set_enabled_aria = /** @type {(inputs: Glossary_Set_Enabled_AriaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`تفعيل المسرد «${i?.name}»`)
};

/**
* | output |
* | --- |
* | "Enable glossary “{name}”" |
*
* @param {Glossary_Set_Enabled_AriaInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const glossary_set_enabled_aria = /** @type {((inputs: Glossary_Set_Enabled_AriaInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Glossary_Set_Enabled_AriaInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_glossary_set_enabled_aria(inputs)
	if (locale === "zh-TW") return zh_tw2_glossary_set_enabled_aria(inputs)
	if (locale === "en") return en_glossary_set_enabled_aria(inputs)
	if (locale === "ja") return ja_glossary_set_enabled_aria(inputs)
	if (locale === "ko") return ko_glossary_set_enabled_aria(inputs)
	if (locale === "fr") return fr_glossary_set_enabled_aria(inputs)
	if (locale === "de") return de_glossary_set_enabled_aria(inputs)
	if (locale === "es") return es_glossary_set_enabled_aria(inputs)
	if (locale === "ru") return ru_glossary_set_enabled_aria(inputs)
	if (locale === "pt") return pt_glossary_set_enabled_aria(inputs)
	if (locale === "it") return it_glossary_set_enabled_aria(inputs)
	return ar_glossary_set_enabled_aria(inputs)
});