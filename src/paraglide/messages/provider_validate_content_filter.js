/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Provider_Validate_Content_FilterInputs */

const zh_provider_validate_content_filter = /** @type {(inputs: Provider_Validate_Content_FilterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`服务商中止了回复（内容过滤）。`)
};

const zh_tw2_provider_validate_content_filter = /** @type {(inputs: Provider_Validate_Content_FilterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`服務商中止了回覆（內容過濾）。`)
};

const en_provider_validate_content_filter = /** @type {(inputs: Provider_Validate_Content_FilterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The provider stopped the reply (content filter).`)
};

const ja_provider_validate_content_filter = /** @type {(inputs: Provider_Validate_Content_FilterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`プロバイダーが応答を停止しました（コンテンツフィルター）。`)
};

const ko_provider_validate_content_filter = /** @type {(inputs: Provider_Validate_Content_FilterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`제공업체가 응답을 중단했습니다(콘텐츠 필터).`)
};

const fr_provider_validate_content_filter = /** @type {(inputs: Provider_Validate_Content_FilterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Le fournisseur a interrompu la réponse (filtre de contenu).`)
};

const de_provider_validate_content_filter = /** @type {(inputs: Provider_Validate_Content_FilterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Der Anbieter hat die Antwort abgebrochen (Inhaltsfilter).`)
};

const es_provider_validate_content_filter = /** @type {(inputs: Provider_Validate_Content_FilterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`El proveedor detuvo la respuesta (filtro de contenido).`)
};

const ru_provider_validate_content_filter = /** @type {(inputs: Provider_Validate_Content_FilterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Провайдер остановил ответ (фильтр контента).`)
};

const pt_provider_validate_content_filter = /** @type {(inputs: Provider_Validate_Content_FilterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`O provedor interrompeu a resposta (filtro de conteúdo).`)
};

const it_provider_validate_content_filter = /** @type {(inputs: Provider_Validate_Content_FilterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Il fornitore ha interrotto la risposta (filtro dei contenuti).`)
};

const ar_provider_validate_content_filter = /** @type {(inputs: Provider_Validate_Content_FilterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`أوقف المزوّد الرد (مرشّح المحتوى).`)
};

/**
* | output |
* | --- |
* | "The provider stopped the reply (content filter)." |
*
* @param {Provider_Validate_Content_FilterInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const provider_validate_content_filter = /** @type {((inputs?: Provider_Validate_Content_FilterInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Provider_Validate_Content_FilterInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_provider_validate_content_filter(inputs)
	if (locale === "zh-TW") return zh_tw2_provider_validate_content_filter(inputs)
	if (locale === "en") return en_provider_validate_content_filter(inputs)
	if (locale === "ja") return ja_provider_validate_content_filter(inputs)
	if (locale === "ko") return ko_provider_validate_content_filter(inputs)
	if (locale === "fr") return fr_provider_validate_content_filter(inputs)
	if (locale === "de") return de_provider_validate_content_filter(inputs)
	if (locale === "es") return es_provider_validate_content_filter(inputs)
	if (locale === "ru") return ru_provider_validate_content_filter(inputs)
	if (locale === "pt") return pt_provider_validate_content_filter(inputs)
	if (locale === "it") return it_provider_validate_content_filter(inputs)
	return ar_provider_validate_content_filter(inputs)
});