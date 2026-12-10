/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_SaveInputs */

const zh_cache_save = /** @type {(inputs: Cache_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`保存`)
};

const zh_tw2_cache_save = /** @type {(inputs: Cache_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`儲存`)
};

const en_cache_save = /** @type {(inputs: Cache_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Save`)
};

const ja_cache_save = /** @type {(inputs: Cache_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`保存`)
};

const ko_cache_save = /** @type {(inputs: Cache_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`저장`)
};

const fr_cache_save = /** @type {(inputs: Cache_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Enregistrer`)
};

const de_cache_save = /** @type {(inputs: Cache_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Speichern`)
};

const es_cache_save = /** @type {(inputs: Cache_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Guardar`)
};

const ru_cache_save = /** @type {(inputs: Cache_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Сохранить`)
};

const pt_cache_save = /** @type {(inputs: Cache_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Guardar`)
};

const it_cache_save = /** @type {(inputs: Cache_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Salva`)
};

const ar_cache_save = /** @type {(inputs: Cache_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`حفظ`)
};

/**
* | output |
* | --- |
* | "Save" |
*
* @param {Cache_SaveInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_save = /** @type {((inputs?: Cache_SaveInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_SaveInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_save(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_save(inputs)
	if (locale === "en") return en_cache_save(inputs)
	if (locale === "ja") return ja_cache_save(inputs)
	if (locale === "ko") return ko_cache_save(inputs)
	if (locale === "fr") return fr_cache_save(inputs)
	if (locale === "de") return de_cache_save(inputs)
	if (locale === "es") return es_cache_save(inputs)
	if (locale === "ru") return ru_cache_save(inputs)
	if (locale === "pt") return pt_cache_save(inputs)
	if (locale === "it") return it_cache_save(inputs)
	return ar_cache_save(inputs)
});