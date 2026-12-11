/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Provider_Validate_Empty_ReplyInputs */

const zh_provider_validate_empty_reply = /** @type {(inputs: Provider_Validate_Empty_ReplyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`引擎返回了空回复。`)
};

const zh_tw2_provider_validate_empty_reply = /** @type {(inputs: Provider_Validate_Empty_ReplyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`引擎傳回了空白回覆。`)
};

const en_provider_validate_empty_reply = /** @type {(inputs: Provider_Validate_Empty_ReplyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The engine returned an empty reply.`)
};

const ja_provider_validate_empty_reply = /** @type {(inputs: Provider_Validate_Empty_ReplyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`エンジンから空の応答が返されました。`)
};

const ko_provider_validate_empty_reply = /** @type {(inputs: Provider_Validate_Empty_ReplyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`엔진이 빈 응답을 반환했습니다.`)
};

const fr_provider_validate_empty_reply = /** @type {(inputs: Provider_Validate_Empty_ReplyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Le moteur a renvoyé une réponse vide.`)
};

const de_provider_validate_empty_reply = /** @type {(inputs: Provider_Validate_Empty_ReplyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Die Engine hat eine leere Antwort zurückgegeben.`)
};

const es_provider_validate_empty_reply = /** @type {(inputs: Provider_Validate_Empty_ReplyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`El motor devolvió una respuesta vacía.`)
};

const ru_provider_validate_empty_reply = /** @type {(inputs: Provider_Validate_Empty_ReplyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Движок вернул пустой ответ.`)
};

const pt_provider_validate_empty_reply = /** @type {(inputs: Provider_Validate_Empty_ReplyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`O mecanismo retornou uma resposta vazia.`)
};

const it_provider_validate_empty_reply = /** @type {(inputs: Provider_Validate_Empty_ReplyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Il motore ha restituito una risposta vuota.`)
};

const ar_provider_validate_empty_reply = /** @type {(inputs: Provider_Validate_Empty_ReplyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`أعاد المحرّك ردًا فارغًا.`)
};

/**
* | output |
* | --- |
* | "The engine returned an empty reply." |
*
* @param {Provider_Validate_Empty_ReplyInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const provider_validate_empty_reply = /** @type {((inputs?: Provider_Validate_Empty_ReplyInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Provider_Validate_Empty_ReplyInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_provider_validate_empty_reply(inputs)
	if (locale === "zh-TW") return zh_tw2_provider_validate_empty_reply(inputs)
	if (locale === "en") return en_provider_validate_empty_reply(inputs)
	if (locale === "ja") return ja_provider_validate_empty_reply(inputs)
	if (locale === "ko") return ko_provider_validate_empty_reply(inputs)
	if (locale === "fr") return fr_provider_validate_empty_reply(inputs)
	if (locale === "de") return de_provider_validate_empty_reply(inputs)
	if (locale === "es") return es_provider_validate_empty_reply(inputs)
	if (locale === "ru") return ru_provider_validate_empty_reply(inputs)
	if (locale === "pt") return pt_provider_validate_empty_reply(inputs)
	if (locale === "it") return it_provider_validate_empty_reply(inputs)
	return ar_provider_validate_empty_reply(inputs)
});