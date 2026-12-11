/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Error_Provider_UnavailableInputs */

const zh_error_provider_unavailable = /** @type {(inputs: Error_Provider_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`当前引擎无法使用，请在设置中检查。`)
};

const zh_tw2_error_provider_unavailable = /** @type {(inputs: Error_Provider_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`目前的引擎無法使用，請在設定中檢查。`)
};

const en_error_provider_unavailable = /** @type {(inputs: Error_Provider_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The current engine cannot be used. Check it in Settings.`)
};

const ja_error_provider_unavailable = /** @type {(inputs: Error_Provider_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`現在のエンジンは使用できません。設定で確認してください。`)
};

const ko_error_provider_unavailable = /** @type {(inputs: Error_Provider_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`현재 엔진을 사용할 수 없습니다. 설정에서 확인하세요.`)
};

const fr_error_provider_unavailable = /** @type {(inputs: Error_Provider_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Le moteur actuel ne peut pas être utilisé. Contrôlez-le dans les paramètres.`)
};

const de_error_provider_unavailable = /** @type {(inputs: Error_Provider_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Die aktuelle Engine kann nicht verwendet werden. Prüfe sie in den Einstellungen.`)
};

const es_error_provider_unavailable = /** @type {(inputs: Error_Provider_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`El motor actual no se puede usar. Revísalo en Ajustes.`)
};

const ru_error_provider_unavailable = /** @type {(inputs: Error_Provider_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Текущий движок не может использоваться. Проверьте его в настройках.`)
};

const pt_error_provider_unavailable = /** @type {(inputs: Error_Provider_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`O mecanismo atual não pode ser usado. Verifique-o nas Configurações.`)
};

const it_error_provider_unavailable = /** @type {(inputs: Error_Provider_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Il motore attuale non può essere usato. Controllalo nelle Impostazioni.`)
};

const ar_error_provider_unavailable = /** @type {(inputs: Error_Provider_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`لا يمكن استخدام المحرّك الحالي. افحصه في الإعدادات.`)
};

/**
* | output |
* | --- |
* | "The current engine cannot be used. Check it in Settings." |
*
* @param {Error_Provider_UnavailableInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const error_provider_unavailable = /** @type {((inputs?: Error_Provider_UnavailableInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Error_Provider_UnavailableInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_error_provider_unavailable(inputs)
	if (locale === "zh-TW") return zh_tw2_error_provider_unavailable(inputs)
	if (locale === "en") return en_error_provider_unavailable(inputs)
	if (locale === "ja") return ja_error_provider_unavailable(inputs)
	if (locale === "ko") return ko_error_provider_unavailable(inputs)
	if (locale === "fr") return fr_error_provider_unavailable(inputs)
	if (locale === "de") return de_error_provider_unavailable(inputs)
	if (locale === "es") return es_error_provider_unavailable(inputs)
	if (locale === "ru") return ru_error_provider_unavailable(inputs)
	if (locale === "pt") return pt_error_provider_unavailable(inputs)
	if (locale === "it") return it_error_provider_unavailable(inputs)
	return ar_error_provider_unavailable(inputs)
});