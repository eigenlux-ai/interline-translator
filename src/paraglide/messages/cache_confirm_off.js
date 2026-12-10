/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_Confirm_OffInputs */

const zh_cache_confirm_off = /** @type {(inputs: Cache_Confirm_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`关闭缓存会删除全部已缓存的译文。`)
};

const zh_tw2_cache_confirm_off = /** @type {(inputs: Cache_Confirm_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`關閉快取會刪除全部已快取的譯文。`)
};

const en_cache_confirm_off = /** @type {(inputs: Cache_Confirm_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Turning the cache off deletes all cached translations.`)
};

const ja_cache_confirm_off = /** @type {(inputs: Cache_Confirm_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`キャッシュをオフにすると、保存済みの翻訳がすべて削除されます。`)
};

const ko_cache_confirm_off = /** @type {(inputs: Cache_Confirm_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`캐시를 끄면 저장된 번역이 모두 삭제됩니다.`)
};

const fr_cache_confirm_off = /** @type {(inputs: Cache_Confirm_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Désactiver le cache supprime toutes les traductions en cache.`)
};

const de_cache_confirm_off = /** @type {(inputs: Cache_Confirm_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Wenn Sie den Cache ausschalten, werden alle zwischengespeicherten Übersetzungen gelöscht.`)
};

const es_cache_confirm_off = /** @type {(inputs: Cache_Confirm_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Al desactivar la caché se borran todas las traducciones guardadas.`)
};

const ru_cache_confirm_off = /** @type {(inputs: Cache_Confirm_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Отключение кэша удалит все сохранённые переводы.`)
};

const pt_cache_confirm_off = /** @type {(inputs: Cache_Confirm_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Desativar o cache elimina todas as traduções em cache.`)
};

const it_cache_confirm_off = /** @type {(inputs: Cache_Confirm_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Disattivando la cache verranno eliminate tutte le traduzioni salvate.`)
};

const ar_cache_confirm_off = /** @type {(inputs: Cache_Confirm_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`يؤدي إيقاف التخزين المؤقت إلى حذف جميع الترجمات المخزنة.`)
};

/**
* | output |
* | --- |
* | "Turning the cache off deletes all cached translations." |
*
* @param {Cache_Confirm_OffInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_confirm_off = /** @type {((inputs?: Cache_Confirm_OffInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_Confirm_OffInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_confirm_off(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_confirm_off(inputs)
	if (locale === "en") return en_cache_confirm_off(inputs)
	if (locale === "ja") return ja_cache_confirm_off(inputs)
	if (locale === "ko") return ko_cache_confirm_off(inputs)
	if (locale === "fr") return fr_cache_confirm_off(inputs)
	if (locale === "de") return de_cache_confirm_off(inputs)
	if (locale === "es") return es_cache_confirm_off(inputs)
	if (locale === "ru") return ru_cache_confirm_off(inputs)
	if (locale === "pt") return pt_cache_confirm_off(inputs)
	if (locale === "it") return it_cache_confirm_off(inputs)
	return ar_cache_confirm_off(inputs)
});