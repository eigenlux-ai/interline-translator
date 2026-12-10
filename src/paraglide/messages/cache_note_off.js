/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_Note_OffInputs */

const zh_cache_note_off = /** @type {(inputs: Cache_Note_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`翻译时不读取也不写入缓存。`)
};

const zh_tw2_cache_note_off = /** @type {(inputs: Cache_Note_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`翻譯時不讀取也不寫入快取。`)
};

const en_cache_note_off = /** @type {(inputs: Cache_Note_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Translations are neither read from nor written to the cache.`)
};

const ja_cache_note_off = /** @type {(inputs: Cache_Note_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`翻訳時にキャッシュの読み込みも保存も行いません。`)
};

const ko_cache_note_off = /** @type {(inputs: Cache_Note_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`번역 시 캐시를 읽거나 저장하지 않습니다.`)
};

const fr_cache_note_off = /** @type {(inputs: Cache_Note_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Les traductions ne sont ni lues depuis le cache ni enregistrées dans le cache.`)
};

const de_cache_note_off = /** @type {(inputs: Cache_Note_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Übersetzungen werden weder aus dem Cache gelesen noch darin gespeichert.`)
};

const es_cache_note_off = /** @type {(inputs: Cache_Note_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Las traducciones no se leen de la caché ni se guardan en ella.`)
};

const ru_cache_note_off = /** @type {(inputs: Cache_Note_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Переводы не читаются из кэша и не сохраняются в нём.`)
};

const pt_cache_note_off = /** @type {(inputs: Cache_Note_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`As traduções não são lidas nem guardadas no cache.`)
};

const it_cache_note_off = /** @type {(inputs: Cache_Note_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Le traduzioni non vengono lette dalla cache né salvate in essa.`)
};

const ar_cache_note_off = /** @type {(inputs: Cache_Note_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`لا تُقرأ الترجمات من التخزين المؤقت ولا تُحفظ فيه.`)
};

/**
* | output |
* | --- |
* | "Translations are neither read from nor written to the cache." |
*
* @param {Cache_Note_OffInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_note_off = /** @type {((inputs?: Cache_Note_OffInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_Note_OffInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_note_off(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_note_off(inputs)
	if (locale === "en") return en_cache_note_off(inputs)
	if (locale === "ja") return ja_cache_note_off(inputs)
	if (locale === "ko") return ko_cache_note_off(inputs)
	if (locale === "fr") return fr_cache_note_off(inputs)
	if (locale === "de") return de_cache_note_off(inputs)
	if (locale === "es") return es_cache_note_off(inputs)
	if (locale === "ru") return ru_cache_note_off(inputs)
	if (locale === "pt") return pt_cache_note_off(inputs)
	if (locale === "it") return it_cache_note_off(inputs)
	return ar_cache_note_off(inputs)
});