/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_Note_RenewInputs */

const zh_cache_note_renew = /** @type {(inputs: Cache_Note_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`每条缓存从最后一次使用起计算有效期。`)
};

const zh_tw2_cache_note_renew = /** @type {(inputs: Cache_Note_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`每筆快取從最後一次使用起計算有效期。`)
};

const en_cache_note_renew = /** @type {(inputs: Cache_Note_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Each entry's lifetime restarts whenever it is used.`)
};

const ja_cache_note_renew = /** @type {(inputs: Cache_Note_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`各キャッシュの有効期間は最後に使用した時点から計算されます。`)
};

const ko_cache_note_renew = /** @type {(inputs: Cache_Note_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`각 캐시의 유효 기간은 마지막 사용 시점부터 계산됩니다.`)
};

const fr_cache_note_renew = /** @type {(inputs: Cache_Note_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`La durée de vie de chaque entrée repart à chaque utilisation.`)
};

const de_cache_note_renew = /** @type {(inputs: Cache_Note_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Die Gültigkeit jedes Eintrags beginnt bei jeder Nutzung neu.`)
};

const es_cache_note_renew = /** @type {(inputs: Cache_Note_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`La vigencia de cada entrada se reinicia cada vez que se usa.`)
};

const ru_cache_note_renew = /** @type {(inputs: Cache_Note_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Срок действия каждой записи отсчитывается заново при каждом использовании.`)
};

const pt_cache_note_renew = /** @type {(inputs: Cache_Note_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`A validade de cada entrada recomeça sempre que é usada.`)
};

const it_cache_note_renew = /** @type {(inputs: Cache_Note_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`La validità di ogni voce riparte a ogni utilizzo.`)
};

const ar_cache_note_renew = /** @type {(inputs: Cache_Note_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`تبدأ صلاحية كل عنصر من جديد عند كل استخدام.`)
};

/**
* | output |
* | --- |
* | "Each entry's lifetime restarts whenever it is used." |
*
* @param {Cache_Note_RenewInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_note_renew = /** @type {((inputs?: Cache_Note_RenewInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_Note_RenewInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_note_renew(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_note_renew(inputs)
	if (locale === "en") return en_cache_note_renew(inputs)
	if (locale === "ja") return ja_cache_note_renew(inputs)
	if (locale === "ko") return ko_cache_note_renew(inputs)
	if (locale === "fr") return fr_cache_note_renew(inputs)
	if (locale === "de") return de_cache_note_renew(inputs)
	if (locale === "es") return es_cache_note_renew(inputs)
	if (locale === "ru") return ru_cache_note_renew(inputs)
	if (locale === "pt") return pt_cache_note_renew(inputs)
	if (locale === "it") return it_cache_note_renew(inputs)
	return ar_cache_note_renew(inputs)
});