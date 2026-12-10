/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_DiscardInputs */

const zh_cache_discard = /** @type {(inputs: Cache_DiscardInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`撤销更改`)
};

const zh_tw2_cache_discard = /** @type {(inputs: Cache_DiscardInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`復原變更`)
};

const en_cache_discard = /** @type {(inputs: Cache_DiscardInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Discard changes`)
};

const ja_cache_discard = /** @type {(inputs: Cache_DiscardInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`変更を取り消す`)
};

const ko_cache_discard = /** @type {(inputs: Cache_DiscardInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`변경 취소`)
};

const fr_cache_discard = /** @type {(inputs: Cache_DiscardInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Annuler les modifications`)
};

const de_cache_discard = /** @type {(inputs: Cache_DiscardInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Änderungen verwerfen`)
};

const es_cache_discard = /** @type {(inputs: Cache_DiscardInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Descartar cambios`)
};

const ru_cache_discard = /** @type {(inputs: Cache_DiscardInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Отменить изменения`)
};

const pt_cache_discard = /** @type {(inputs: Cache_DiscardInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Descartar alterações`)
};

const it_cache_discard = /** @type {(inputs: Cache_DiscardInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Annulla modifiche`)
};

const ar_cache_discard = /** @type {(inputs: Cache_DiscardInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`تجاهل التغييرات`)
};

/**
* | output |
* | --- |
* | "Discard changes" |
*
* @param {Cache_DiscardInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_discard = /** @type {((inputs?: Cache_DiscardInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_DiscardInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_discard(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_discard(inputs)
	if (locale === "en") return en_cache_discard(inputs)
	if (locale === "ja") return ja_cache_discard(inputs)
	if (locale === "ko") return ko_cache_discard(inputs)
	if (locale === "fr") return fr_cache_discard(inputs)
	if (locale === "de") return de_cache_discard(inputs)
	if (locale === "es") return es_cache_discard(inputs)
	if (locale === "ru") return ru_cache_discard(inputs)
	if (locale === "pt") return pt_cache_discard(inputs)
	if (locale === "it") return it_cache_discard(inputs)
	return ar_cache_discard(inputs)
});