/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Provider_Edit_PendingInputs */

const zh_provider_edit_pending = /** @type {(inputs: Provider_Edit_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`改动验证通过后才会生效。`)
};

const zh_tw2_provider_edit_pending = /** @type {(inputs: Provider_Edit_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`變更通過驗證後才會生效。`)
};

const en_provider_edit_pending = /** @type {(inputs: Provider_Edit_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Changes take effect after validation passes.`)
};

const ja_provider_edit_pending = /** @type {(inputs: Provider_Edit_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`変更は検証に合格してから反映されます。`)
};

const ko_provider_edit_pending = /** @type {(inputs: Provider_Edit_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`변경 사항은 검증을 통과한 후 적용됩니다.`)
};

const fr_provider_edit_pending = /** @type {(inputs: Provider_Edit_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Les modifications s’appliquent une fois la vérification réussie.`)
};

const de_provider_edit_pending = /** @type {(inputs: Provider_Edit_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Änderungen werden erst nach erfolgreicher Überprüfung wirksam.`)
};

const es_provider_edit_pending = /** @type {(inputs: Provider_Edit_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Los cambios se aplican cuando la validación es correcta.`)
};

const ru_provider_edit_pending = /** @type {(inputs: Provider_Edit_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Изменения вступят в силу после успешной проверки.`)
};

const pt_provider_edit_pending = /** @type {(inputs: Provider_Edit_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`As alterações entram em vigor após a validação.`)
};

const it_provider_edit_pending = /** @type {(inputs: Provider_Edit_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Le modifiche si applicano dopo una verifica riuscita.`)
};

const ar_provider_edit_pending = /** @type {(inputs: Provider_Edit_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`تسري التغييرات بعد نجاح التحقق.`)
};

/**
* | output |
* | --- |
* | "Changes take effect after validation passes." |
*
* @param {Provider_Edit_PendingInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const provider_edit_pending = /** @type {((inputs?: Provider_Edit_PendingInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Provider_Edit_PendingInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_provider_edit_pending(inputs)
	if (locale === "zh-TW") return zh_tw2_provider_edit_pending(inputs)
	if (locale === "en") return en_provider_edit_pending(inputs)
	if (locale === "ja") return ja_provider_edit_pending(inputs)
	if (locale === "ko") return ko_provider_edit_pending(inputs)
	if (locale === "fr") return fr_provider_edit_pending(inputs)
	if (locale === "de") return de_provider_edit_pending(inputs)
	if (locale === "es") return es_provider_edit_pending(inputs)
	if (locale === "ru") return ru_provider_edit_pending(inputs)
	if (locale === "pt") return pt_provider_edit_pending(inputs)
	if (locale === "it") return it_provider_edit_pending(inputs)
	return ar_provider_edit_pending(inputs)
});