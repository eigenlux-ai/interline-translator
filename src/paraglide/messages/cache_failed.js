/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{ error: NonNullable<unknown> }} Cache_FailedInputs */

const zh_cache_failed = /** @type {(inputs: Cache_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`无法更新缓存：${i?.error}`)
};

const zh_tw2_cache_failed = /** @type {(inputs: Cache_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`無法更新快取：${i?.error}`)
};

const en_cache_failed = /** @type {(inputs: Cache_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Couldn’t update the cache: ${i?.error}`)
};

const ja_cache_failed = /** @type {(inputs: Cache_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`キャッシュを更新できませんでした：${i?.error}`)
};

const ko_cache_failed = /** @type {(inputs: Cache_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`캐시를 업데이트할 수 없습니다: ${i?.error}`)
};

const fr_cache_failed = /** @type {(inputs: Cache_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Impossible de mettre le cache à jour : ${i?.error}`)
};

const de_cache_failed = /** @type {(inputs: Cache_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Der Cache konnte nicht aktualisiert werden: ${i?.error}`)
};

const es_cache_failed = /** @type {(inputs: Cache_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`No se pudo actualizar la caché: ${i?.error}`)
};

const ru_cache_failed = /** @type {(inputs: Cache_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Не удалось обновить кеш: ${i?.error}`)
};

const pt_cache_failed = /** @type {(inputs: Cache_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Não foi possível atualizar o cache: ${i?.error}`)
};

const it_cache_failed = /** @type {(inputs: Cache_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Impossibile aggiornare la cache: ${i?.error}`)
};

const ar_cache_failed = /** @type {(inputs: Cache_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`تعذّر تحديث الذاكرة المؤقتة: ${i?.error}`)
};

/**
* | output |
* | --- |
* | "Couldn’t update the cache: {error}" |
*
* @param {Cache_FailedInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_failed = /** @type {((inputs: Cache_FailedInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_FailedInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_failed(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_failed(inputs)
	if (locale === "en") return en_cache_failed(inputs)
	if (locale === "ja") return ja_cache_failed(inputs)
	if (locale === "ko") return ko_cache_failed(inputs)
	if (locale === "fr") return fr_cache_failed(inputs)
	if (locale === "de") return de_cache_failed(inputs)
	if (locale === "es") return es_cache_failed(inputs)
	if (locale === "ru") return ru_cache_failed(inputs)
	if (locale === "pt") return pt_cache_failed(inputs)
	if (locale === "it") return it_cache_failed(inputs)
	return ar_cache_failed(inputs)
});