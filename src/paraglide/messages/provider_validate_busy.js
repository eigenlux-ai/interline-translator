/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Provider_Validate_BusyInputs */

const zh_provider_validate_busy = /** @type {(inputs: Provider_Validate_BusyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`翻译任务繁忙，验证没有执行，请稍后重试。`)
};

const zh_tw2_provider_validate_busy = /** @type {(inputs: Provider_Validate_BusyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`翻譯工作繁忙，驗證沒有執行，請稍後重試。`)
};

const en_provider_validate_busy = /** @type {(inputs: Provider_Validate_BusyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Translation is busy, so the check did not run. Try again shortly.`)
};

const ja_provider_validate_busy = /** @type {(inputs: Provider_Validate_BusyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`翻訳処理が混み合っているため、検証は実行されませんでした。しばらくしてからもう一度お試しください。`)
};

const ko_provider_validate_busy = /** @type {(inputs: Provider_Validate_BusyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`번역 작업이 많아 검증이 실행되지 않았습니다. 잠시 후 다시 시도하세요.`)
};

const fr_provider_validate_busy = /** @type {(inputs: Provider_Validate_BusyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Les traductions sont saturées : la vérification n’a pas été effectuée. Réessayez dans un instant.`)
};

const de_provider_validate_busy = /** @type {(inputs: Provider_Validate_BusyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Die Übersetzung ist ausgelastet, daher wurde die Prüfung nicht ausgeführt. Versuche es gleich noch einmal.`)
};

const es_provider_validate_busy = /** @type {(inputs: Provider_Validate_BusyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Las traducciones están ocupadas, así que la comprobación no se ejecutó. Vuelve a intentarlo en un momento.`)
};

const ru_provider_validate_busy = /** @type {(inputs: Provider_Validate_BusyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Переводчик занят, поэтому проверка не выполнялась. Повторите попытку чуть позже.`)
};

const pt_provider_validate_busy = /** @type {(inputs: Provider_Validate_BusyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`As traduções estão ocupadas, então a verificação não foi executada. Tente novamente em instantes.`)
};

const it_provider_validate_busy = /** @type {(inputs: Provider_Validate_BusyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Le traduzioni sono occupate, quindi il controllo non è stato eseguito. Riprova tra poco.`)
};

const ar_provider_validate_busy = /** @type {(inputs: Provider_Validate_BusyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`الترجمة مشغولة، لذا لم يُنفَّذ الفحص. حاول مرة أخرى بعد قليل.`)
};

/**
* | output |
* | --- |
* | "Translation is busy, so the check did not run. Try again shortly." |
*
* @param {Provider_Validate_BusyInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const provider_validate_busy = /** @type {((inputs?: Provider_Validate_BusyInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Provider_Validate_BusyInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_provider_validate_busy(inputs)
	if (locale === "zh-TW") return zh_tw2_provider_validate_busy(inputs)
	if (locale === "en") return en_provider_validate_busy(inputs)
	if (locale === "ja") return ja_provider_validate_busy(inputs)
	if (locale === "ko") return ko_provider_validate_busy(inputs)
	if (locale === "fr") return fr_provider_validate_busy(inputs)
	if (locale === "de") return de_provider_validate_busy(inputs)
	if (locale === "es") return es_provider_validate_busy(inputs)
	if (locale === "ru") return ru_provider_validate_busy(inputs)
	if (locale === "pt") return pt_provider_validate_busy(inputs)
	if (locale === "it") return it_provider_validate_busy(inputs)
	return ar_provider_validate_busy(inputs)
});