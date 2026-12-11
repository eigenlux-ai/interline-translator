/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Provider_In_Use_DefaultInputs */

const zh_provider_in_use_default = /** @type {(inputs: Provider_In_Use_DefaultInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`正在作为默认引擎使用，请先更换默认引擎。`)
};

const zh_tw2_provider_in_use_default = /** @type {(inputs: Provider_In_Use_DefaultInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`正作為預設引擎使用，請先更換預設引擎。`)
};

const en_provider_in_use_default = /** @type {(inputs: Provider_In_Use_DefaultInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`In use as the default engine. Choose another default first.`)
};

const ja_provider_in_use_default = /** @type {(inputs: Provider_In_Use_DefaultInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`既定のエンジンとして使用中です。先に別の既定エンジンを選んでください。`)
};

const ko_provider_in_use_default = /** @type {(inputs: Provider_In_Use_DefaultInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`기본 엔진으로 사용 중입니다. 먼저 다른 기본 엔진을 선택하세요.`)
};

const fr_provider_in_use_default = /** @type {(inputs: Provider_In_Use_DefaultInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Utilisé comme moteur par défaut. Choisissez d’abord un autre moteur par défaut.`)
};

const de_provider_in_use_default = /** @type {(inputs: Provider_In_Use_DefaultInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Wird als Standard-Engine verwendet. Wähle zuerst eine andere Standard-Engine.`)
};

const es_provider_in_use_default = /** @type {(inputs: Provider_In_Use_DefaultInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`En uso como motor predeterminado. Elige primero otro motor predeterminado.`)
};

const ru_provider_in_use_default = /** @type {(inputs: Provider_In_Use_DefaultInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Используется как движок по умолчанию. Сначала выберите другой движок по умолчанию.`)
};

const pt_provider_in_use_default = /** @type {(inputs: Provider_In_Use_DefaultInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Em uso como mecanismo padrão. Escolha outro mecanismo padrão primeiro.`)
};

const it_provider_in_use_default = /** @type {(inputs: Provider_In_Use_DefaultInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`In uso come motore predefinito. Scegli prima un altro motore predefinito.`)
};

const ar_provider_in_use_default = /** @type {(inputs: Provider_In_Use_DefaultInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`مستخدم كمحرّك افتراضي. اختر محرّكًا افتراضيًا آخر أولًا.`)
};

/**
* | output |
* | --- |
* | "In use as the default engine. Choose another default first." |
*
* @param {Provider_In_Use_DefaultInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const provider_in_use_default = /** @type {((inputs?: Provider_In_Use_DefaultInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Provider_In_Use_DefaultInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_provider_in_use_default(inputs)
	if (locale === "zh-TW") return zh_tw2_provider_in_use_default(inputs)
	if (locale === "en") return en_provider_in_use_default(inputs)
	if (locale === "ja") return ja_provider_in_use_default(inputs)
	if (locale === "ko") return ko_provider_in_use_default(inputs)
	if (locale === "fr") return fr_provider_in_use_default(inputs)
	if (locale === "de") return de_provider_in_use_default(inputs)
	if (locale === "es") return es_provider_in_use_default(inputs)
	if (locale === "ru") return ru_provider_in_use_default(inputs)
	if (locale === "pt") return pt_provider_in_use_default(inputs)
	if (locale === "it") return it_provider_in_use_default(inputs)
	return ar_provider_in_use_default(inputs)
});