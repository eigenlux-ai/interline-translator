/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Provider_Validate_And_SaveInputs */

const zh_provider_validate_and_save = /** @type {(inputs: Provider_Validate_And_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`验证并保存`)
};

const zh_tw2_provider_validate_and_save = /** @type {(inputs: Provider_Validate_And_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`驗證並儲存`)
};

const en_provider_validate_and_save = /** @type {(inputs: Provider_Validate_And_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Validate and save`)
};

const ja_provider_validate_and_save = /** @type {(inputs: Provider_Validate_And_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`検証して保存`)
};

const ko_provider_validate_and_save = /** @type {(inputs: Provider_Validate_And_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`검증 후 저장`)
};

const fr_provider_validate_and_save = /** @type {(inputs: Provider_Validate_And_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vérifier et enregistrer`)
};

const de_provider_validate_and_save = /** @type {(inputs: Provider_Validate_And_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Überprüfen und speichern`)
};

const es_provider_validate_and_save = /** @type {(inputs: Provider_Validate_And_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Validar y guardar`)
};

const ru_provider_validate_and_save = /** @type {(inputs: Provider_Validate_And_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Проверить и сохранить`)
};

const pt_provider_validate_and_save = /** @type {(inputs: Provider_Validate_And_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Validar e salvar`)
};

const it_provider_validate_and_save = /** @type {(inputs: Provider_Validate_And_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Verifica e salva`)
};

const ar_provider_validate_and_save = /** @type {(inputs: Provider_Validate_And_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`تحقّق واحفظ`)
};

/**
* | output |
* | --- |
* | "Validate and save" |
*
* @param {Provider_Validate_And_SaveInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const provider_validate_and_save = /** @type {((inputs?: Provider_Validate_And_SaveInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Provider_Validate_And_SaveInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_provider_validate_and_save(inputs)
	if (locale === "zh-TW") return zh_tw2_provider_validate_and_save(inputs)
	if (locale === "en") return en_provider_validate_and_save(inputs)
	if (locale === "ja") return ja_provider_validate_and_save(inputs)
	if (locale === "ko") return ko_provider_validate_and_save(inputs)
	if (locale === "fr") return fr_provider_validate_and_save(inputs)
	if (locale === "de") return de_provider_validate_and_save(inputs)
	if (locale === "es") return es_provider_validate_and_save(inputs)
	if (locale === "ru") return ru_provider_validate_and_save(inputs)
	if (locale === "pt") return pt_provider_validate_and_save(inputs)
	if (locale === "it") return it_provider_validate_and_save(inputs)
	return ar_provider_validate_and_save(inputs)
});