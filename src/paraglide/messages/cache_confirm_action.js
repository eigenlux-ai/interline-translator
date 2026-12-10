/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_Confirm_ActionInputs */

const zh_cache_confirm_action = /** @type {(inputs: Cache_Confirm_ActionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`保存并删除`)
};

const zh_tw2_cache_confirm_action = /** @type {(inputs: Cache_Confirm_ActionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`儲存並刪除`)
};

const en_cache_confirm_action = /** @type {(inputs: Cache_Confirm_ActionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Save and delete`)
};

const ja_cache_confirm_action = /** @type {(inputs: Cache_Confirm_ActionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`保存して削除`)
};

const ko_cache_confirm_action = /** @type {(inputs: Cache_Confirm_ActionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`저장 후 삭제`)
};

const fr_cache_confirm_action = /** @type {(inputs: Cache_Confirm_ActionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Enregistrer et supprimer`)
};

const de_cache_confirm_action = /** @type {(inputs: Cache_Confirm_ActionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Speichern und löschen`)
};

const es_cache_confirm_action = /** @type {(inputs: Cache_Confirm_ActionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Guardar y borrar`)
};

const ru_cache_confirm_action = /** @type {(inputs: Cache_Confirm_ActionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Сохранить и удалить`)
};

const pt_cache_confirm_action = /** @type {(inputs: Cache_Confirm_ActionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Guardar e eliminar`)
};

const it_cache_confirm_action = /** @type {(inputs: Cache_Confirm_ActionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Salva ed elimina`)
};

const ar_cache_confirm_action = /** @type {(inputs: Cache_Confirm_ActionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`حفظ وحذف`)
};

/**
* | output |
* | --- |
* | "Save and delete" |
*
* @param {Cache_Confirm_ActionInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_confirm_action = /** @type {((inputs?: Cache_Confirm_ActionInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_Confirm_ActionInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_confirm_action(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_confirm_action(inputs)
	if (locale === "en") return en_cache_confirm_action(inputs)
	if (locale === "ja") return ja_cache_confirm_action(inputs)
	if (locale === "ko") return ko_cache_confirm_action(inputs)
	if (locale === "fr") return fr_cache_confirm_action(inputs)
	if (locale === "de") return de_cache_confirm_action(inputs)
	if (locale === "es") return es_cache_confirm_action(inputs)
	if (locale === "ru") return ru_cache_confirm_action(inputs)
	if (locale === "pt") return pt_cache_confirm_action(inputs)
	if (locale === "it") return it_cache_confirm_action(inputs)
	return ar_cache_confirm_action(inputs)
});