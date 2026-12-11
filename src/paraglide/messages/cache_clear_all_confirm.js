/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_Clear_All_ConfirmInputs */

const zh_cache_clear_all_confirm = /** @type {(inputs: Cache_Clear_All_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`删除所有已缓存的网页和字幕译文？`)
};

const zh_tw2_cache_clear_all_confirm = /** @type {(inputs: Cache_Clear_All_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`刪除所有已快取的網頁和字幕譯文？`)
};

const en_cache_clear_all_confirm = /** @type {(inputs: Cache_Clear_All_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Delete all cached page and subtitle translations?`)
};

const ja_cache_clear_all_confirm = /** @type {(inputs: Cache_Clear_All_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`ページと字幕の翻訳キャッシュをすべて削除しますか？`)
};

const ko_cache_clear_all_confirm = /** @type {(inputs: Cache_Clear_All_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`캐시된 페이지 및 자막 번역을 모두 삭제할까요?`)
};

const fr_cache_clear_all_confirm = /** @type {(inputs: Cache_Clear_All_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Supprimer toutes les traductions de pages et de sous-titres en cache ?`)
};

const de_cache_clear_all_confirm = /** @type {(inputs: Cache_Clear_All_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Alle zwischengespeicherten Seiten- und Untertitelübersetzungen löschen?`)
};

const es_cache_clear_all_confirm = /** @type {(inputs: Cache_Clear_All_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`¿Eliminar todas las traducciones de páginas y subtítulos almacenadas en caché?`)
};

const ru_cache_clear_all_confirm = /** @type {(inputs: Cache_Clear_All_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Удалить из кеша все переводы страниц и субтитров?`)
};

const pt_cache_clear_all_confirm = /** @type {(inputs: Cache_Clear_All_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Excluir todas as traduções de páginas e legendas em cache?`)
};

const it_cache_clear_all_confirm = /** @type {(inputs: Cache_Clear_All_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Eliminare dalla cache tutte le traduzioni di pagine e sottotitoli?`)
};

const ar_cache_clear_all_confirm = /** @type {(inputs: Cache_Clear_All_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`هل تريد حذف كل ترجمات الصفحات والترجمات النصية المخزنة مؤقتًا؟`)
};

/**
* | output |
* | --- |
* | "Delete all cached page and subtitle translations?" |
*
* @param {Cache_Clear_All_ConfirmInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_clear_all_confirm = /** @type {((inputs?: Cache_Clear_All_ConfirmInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_Clear_All_ConfirmInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_clear_all_confirm(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_clear_all_confirm(inputs)
	if (locale === "en") return en_cache_clear_all_confirm(inputs)
	if (locale === "ja") return ja_cache_clear_all_confirm(inputs)
	if (locale === "ko") return ko_cache_clear_all_confirm(inputs)
	if (locale === "fr") return fr_cache_clear_all_confirm(inputs)
	if (locale === "de") return de_cache_clear_all_confirm(inputs)
	if (locale === "es") return es_cache_clear_all_confirm(inputs)
	if (locale === "ru") return ru_cache_clear_all_confirm(inputs)
	if (locale === "pt") return pt_cache_clear_all_confirm(inputs)
	if (locale === "it") return it_cache_clear_all_confirm(inputs)
	return ar_cache_clear_all_confirm(inputs)
});