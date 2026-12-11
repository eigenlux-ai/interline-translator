/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Provider_Validate_Output_LimitInputs */

const zh_provider_validate_output_limit = /** @type {(inputs: Provider_Validate_Output_LimitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`回复被输出上限截断，请调高输出上限。`)
};

const zh_tw2_provider_validate_output_limit = /** @type {(inputs: Provider_Validate_Output_LimitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`回覆被輸出上限截斷，請調高輸出上限。`)
};

const en_provider_validate_output_limit = /** @type {(inputs: Provider_Validate_Output_LimitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The reply was cut off by the output limit. Raise the max output tokens.`)
};

const ja_provider_validate_output_limit = /** @type {(inputs: Provider_Validate_Output_LimitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`出力上限で応答が途中で切れました。出力トークン上限を引き上げてください。`)
};

const ko_provider_validate_output_limit = /** @type {(inputs: Provider_Validate_Output_LimitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`출력 한도 때문에 응답이 잘렸습니다. 최대 출력 토큰을 늘리세요.`)
};

const fr_provider_validate_output_limit = /** @type {(inputs: Provider_Validate_Output_LimitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`La réponse a été tronquée par la limite de sortie. Augmentez le nombre maximal de jetons de sortie.`)
};

const de_provider_validate_output_limit = /** @type {(inputs: Provider_Validate_Output_LimitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Die Antwort wurde durch das Ausgabelimit abgeschnitten. Erhöhe die maximalen Ausgabe-Tokens.`)
};

const es_provider_validate_output_limit = /** @type {(inputs: Provider_Validate_Output_LimitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`La respuesta se cortó por el límite de salida. Aumenta el máximo de tokens de salida.`)
};

const ru_provider_validate_output_limit = /** @type {(inputs: Provider_Validate_Output_LimitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ответ обрезан лимитом вывода. Увеличьте максимальное число выходных токенов.`)
};

const pt_provider_validate_output_limit = /** @type {(inputs: Provider_Validate_Output_LimitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`A resposta foi cortada pelo limite de saída. Aumente o máximo de tokens de saída.`)
};

const it_provider_validate_output_limit = /** @type {(inputs: Provider_Validate_Output_LimitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`La risposta è stata troncata dal limite di output. Aumenta il numero massimo di token di output.`)
};

const ar_provider_validate_output_limit = /** @type {(inputs: Provider_Validate_Output_LimitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`قُطع الرد بسبب حد الإخراج. ارفع الحد الأقصى لرموز الإخراج.`)
};

/**
* | output |
* | --- |
* | "The reply was cut off by the output limit. Raise the max output tokens." |
*
* @param {Provider_Validate_Output_LimitInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const provider_validate_output_limit = /** @type {((inputs?: Provider_Validate_Output_LimitInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Provider_Validate_Output_LimitInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_provider_validate_output_limit(inputs)
	if (locale === "zh-TW") return zh_tw2_provider_validate_output_limit(inputs)
	if (locale === "en") return en_provider_validate_output_limit(inputs)
	if (locale === "ja") return ja_provider_validate_output_limit(inputs)
	if (locale === "ko") return ko_provider_validate_output_limit(inputs)
	if (locale === "fr") return fr_provider_validate_output_limit(inputs)
	if (locale === "de") return de_provider_validate_output_limit(inputs)
	if (locale === "es") return es_provider_validate_output_limit(inputs)
	if (locale === "ru") return ru_provider_validate_output_limit(inputs)
	if (locale === "pt") return pt_provider_validate_output_limit(inputs)
	if (locale === "it") return it_provider_validate_output_limit(inputs)
	return ar_provider_validate_output_limit(inputs)
});