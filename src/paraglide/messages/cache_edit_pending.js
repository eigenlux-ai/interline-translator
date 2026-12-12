/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_Edit_PendingInputs */

const zh_cache_edit_pending = /** @type {(inputs: Cache_Edit_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`改动保存后才会生效。`)
};

const zh_tw2_cache_edit_pending = /** @type {(inputs: Cache_Edit_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`變更儲存後才會生效。`)
};

const en_cache_edit_pending = /** @type {(inputs: Cache_Edit_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Save changes for them to take effect.`)
};

const ja_cache_edit_pending = /** @type {(inputs: Cache_Edit_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`変更は保存後に反映されます。`)
};

const ko_cache_edit_pending = /** @type {(inputs: Cache_Edit_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`변경 사항은 저장해야 적용됩니다.`)
};

const fr_cache_edit_pending = /** @type {(inputs: Cache_Edit_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Enregistrez les modifications pour les appliquer.`)
};

const de_cache_edit_pending = /** @type {(inputs: Cache_Edit_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Änderungen werden erst nach dem Speichern wirksam.`)
};

const es_cache_edit_pending = /** @type {(inputs: Cache_Edit_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Guarda los cambios para aplicarlos.`)
};

const ru_cache_edit_pending = /** @type {(inputs: Cache_Edit_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Изменения вступят в силу после сохранения.`)
};

const pt_cache_edit_pending = /** @type {(inputs: Cache_Edit_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Guarde as alterações para que entrem em vigor.`)
};

const it_cache_edit_pending = /** @type {(inputs: Cache_Edit_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Salva le modifiche per applicarle.`)
};

const ar_cache_edit_pending = /** @type {(inputs: Cache_Edit_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`احفظ التغييرات لتطبيقها.`)
};

/**
* | output |
* | --- |
* | "Save changes for them to take effect." |
*
* @param {Cache_Edit_PendingInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_edit_pending = /** @type {((inputs?: Cache_Edit_PendingInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_Edit_PendingInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_edit_pending(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_edit_pending(inputs)
	if (locale === "en") return en_cache_edit_pending(inputs)
	if (locale === "ja") return ja_cache_edit_pending(inputs)
	if (locale === "ko") return ko_cache_edit_pending(inputs)
	if (locale === "fr") return fr_cache_edit_pending(inputs)
	if (locale === "de") return de_cache_edit_pending(inputs)
	if (locale === "es") return es_cache_edit_pending(inputs)
	if (locale === "ru") return ru_cache_edit_pending(inputs)
	if (locale === "pt") return pt_cache_edit_pending(inputs)
	if (locale === "it") return it_cache_edit_pending(inputs)
	return ar_cache_edit_pending(inputs)
});