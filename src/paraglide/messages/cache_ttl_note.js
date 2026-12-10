/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_Ttl_NoteInputs */

const zh_cache_ttl_note = /** @type {(inputs: Cache_Ttl_NoteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`缓存 30 天后自动过期。`)
};

const zh_tw2_cache_ttl_note = /** @type {(inputs: Cache_Ttl_NoteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`快取 30 天後自動過期。`)
};

const en_cache_ttl_note = /** @type {(inputs: Cache_Ttl_NoteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cached translations expire after 30 days.`)
};

const ja_cache_ttl_note = /** @type {(inputs: Cache_Ttl_NoteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`キャッシュは 30 日で自動的に期限切れになります。`)
};

const ko_cache_ttl_note = /** @type {(inputs: Cache_Ttl_NoteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`캐시는 30일 후 자동으로 만료됩니다.`)
};

const fr_cache_ttl_note = /** @type {(inputs: Cache_Ttl_NoteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Les traductions en cache expirent après 30 jours.`)
};

const de_cache_ttl_note = /** @type {(inputs: Cache_Ttl_NoteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zwischengespeicherte Übersetzungen laufen nach 30 Tagen ab.`)
};

const es_cache_ttl_note = /** @type {(inputs: Cache_Ttl_NoteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Las traducciones en caché caducan a los 30 días.`)
};

const ru_cache_ttl_note = /** @type {(inputs: Cache_Ttl_NoteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Переводы в кэше устаревают через 30 дней.`)
};

const pt_cache_ttl_note = /** @type {(inputs: Cache_Ttl_NoteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`As traduções em cache expiram após 30 dias.`)
};

const it_cache_ttl_note = /** @type {(inputs: Cache_Ttl_NoteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Le traduzioni in cache scadono dopo 30 giorni.`)
};

const ar_cache_ttl_note = /** @type {(inputs: Cache_Ttl_NoteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`تنتهي صلاحية الترجمات المخزنة بعد 30 يومًا.`)
};

/**
* | output |
* | --- |
* | "Cached translations expire after 30 days." |
*
* @param {Cache_Ttl_NoteInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_ttl_note = /** @type {((inputs?: Cache_Ttl_NoteInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_Ttl_NoteInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_ttl_note(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_ttl_note(inputs)
	if (locale === "en") return en_cache_ttl_note(inputs)
	if (locale === "ja") return ja_cache_ttl_note(inputs)
	if (locale === "ko") return ko_cache_ttl_note(inputs)
	if (locale === "fr") return fr_cache_ttl_note(inputs)
	if (locale === "de") return de_cache_ttl_note(inputs)
	if (locale === "es") return es_cache_ttl_note(inputs)
	if (locale === "ru") return ru_cache_ttl_note(inputs)
	if (locale === "pt") return pt_cache_ttl_note(inputs)
	if (locale === "it") return it_cache_ttl_note(inputs)
	return ar_cache_ttl_note(inputs)
});