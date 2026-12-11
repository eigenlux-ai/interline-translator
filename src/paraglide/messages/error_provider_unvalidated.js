/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Error_Provider_UnvalidatedInputs */

const zh_error_provider_unvalidated = /** @type {(inputs: Error_Provider_UnvalidatedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`当前引擎尚未验证，无法使用。请在设置中验证。`)
};

const zh_tw2_error_provider_unvalidated = /** @type {(inputs: Error_Provider_UnvalidatedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`目前的引擎尚未驗證，無法使用。請在設定中驗證。`)
};

const en_error_provider_unvalidated = /** @type {(inputs: Error_Provider_UnvalidatedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The current engine has not been validated and cannot be used. Validate it in Settings.`)
};

const ja_error_provider_unvalidated = /** @type {(inputs: Error_Provider_UnvalidatedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`現在のエンジンは未検証のため使用できません。設定で検証してください。`)
};

const ko_error_provider_unvalidated = /** @type {(inputs: Error_Provider_UnvalidatedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`현재 엔진이 아직 검증되지 않아 사용할 수 없습니다. 설정에서 검증하세요.`)
};

const fr_error_provider_unvalidated = /** @type {(inputs: Error_Provider_UnvalidatedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Le moteur actuel n’a pas été vérifié et ne peut pas être utilisé. Vérifiez-le dans les paramètres.`)
};

const de_error_provider_unvalidated = /** @type {(inputs: Error_Provider_UnvalidatedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Die aktuelle Engine wurde noch nicht überprüft und kann nicht verwendet werden. Überprüfe sie in den Einstellungen.`)
};

const es_error_provider_unvalidated = /** @type {(inputs: Error_Provider_UnvalidatedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`El motor actual no se ha validado y no se puede usar. Valídalo en Ajustes.`)
};

const ru_error_provider_unvalidated = /** @type {(inputs: Error_Provider_UnvalidatedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Текущий движок не проверен и не может использоваться. Проверьте его в настройках.`)
};

const pt_error_provider_unvalidated = /** @type {(inputs: Error_Provider_UnvalidatedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`O mecanismo atual não foi validado e não pode ser usado. Valide-o nas Configurações.`)
};

const it_error_provider_unvalidated = /** @type {(inputs: Error_Provider_UnvalidatedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Il motore attuale non è stato verificato e non può essere usato. Verificalo nelle Impostazioni.`)
};

const ar_error_provider_unvalidated = /** @type {(inputs: Error_Provider_UnvalidatedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`لم يتم التحقق من المحرّك الحالي ولا يمكن استخدامه. تحقّق منه في الإعدادات.`)
};

/**
* | output |
* | --- |
* | "The current engine has not been validated and cannot be used. Validate it in Settings." |
*
* @param {Error_Provider_UnvalidatedInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const error_provider_unvalidated = /** @type {((inputs?: Error_Provider_UnvalidatedInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Error_Provider_UnvalidatedInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_error_provider_unvalidated(inputs)
	if (locale === "zh-TW") return zh_tw2_error_provider_unvalidated(inputs)
	if (locale === "en") return en_error_provider_unvalidated(inputs)
	if (locale === "ja") return ja_error_provider_unvalidated(inputs)
	if (locale === "ko") return ko_error_provider_unvalidated(inputs)
	if (locale === "fr") return fr_error_provider_unvalidated(inputs)
	if (locale === "de") return de_error_provider_unvalidated(inputs)
	if (locale === "es") return es_error_provider_unvalidated(inputs)
	if (locale === "ru") return ru_error_provider_unvalidated(inputs)
	if (locale === "pt") return pt_error_provider_unvalidated(inputs)
	if (locale === "it") return it_error_provider_unvalidated(inputs)
	return ar_error_provider_unvalidated(inputs)
});