/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Provider_Discard_ChangesInputs */

const zh_provider_discard_changes = /** @type {(inputs: Provider_Discard_ChangesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`放弃修改`)
};

const zh_tw2_provider_discard_changes = /** @type {(inputs: Provider_Discard_ChangesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`捨棄變更`)
};

const en_provider_discard_changes = /** @type {(inputs: Provider_Discard_ChangesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Discard changes`)
};

const ja_provider_discard_changes = /** @type {(inputs: Provider_Discard_ChangesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`変更を破棄`)
};

const ko_provider_discard_changes = /** @type {(inputs: Provider_Discard_ChangesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`변경 취소`)
};

const fr_provider_discard_changes = /** @type {(inputs: Provider_Discard_ChangesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Annuler les modifications`)
};

const de_provider_discard_changes = /** @type {(inputs: Provider_Discard_ChangesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Änderungen verwerfen`)
};

const es_provider_discard_changes = /** @type {(inputs: Provider_Discard_ChangesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Descartar cambios`)
};

const ru_provider_discard_changes = /** @type {(inputs: Provider_Discard_ChangesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Отменить изменения`)
};

const pt_provider_discard_changes = /** @type {(inputs: Provider_Discard_ChangesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Descartar alterações`)
};

const it_provider_discard_changes = /** @type {(inputs: Provider_Discard_ChangesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Annulla modifiche`)
};

const ar_provider_discard_changes = /** @type {(inputs: Provider_Discard_ChangesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`تجاهل التغييرات`)
};

/**
* | output |
* | --- |
* | "Discard changes" |
*
* @param {Provider_Discard_ChangesInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const provider_discard_changes = /** @type {((inputs?: Provider_Discard_ChangesInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Provider_Discard_ChangesInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_provider_discard_changes(inputs)
	if (locale === "zh-TW") return zh_tw2_provider_discard_changes(inputs)
	if (locale === "en") return en_provider_discard_changes(inputs)
	if (locale === "ja") return ja_provider_discard_changes(inputs)
	if (locale === "ko") return ko_provider_discard_changes(inputs)
	if (locale === "fr") return fr_provider_discard_changes(inputs)
	if (locale === "de") return de_provider_discard_changes(inputs)
	if (locale === "es") return es_provider_discard_changes(inputs)
	if (locale === "ru") return ru_provider_discard_changes(inputs)
	if (locale === "pt") return pt_provider_discard_changes(inputs)
	if (locale === "it") return it_provider_discard_changes(inputs)
	return ar_provider_discard_changes(inputs)
});