/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{ name: NonNullable<unknown> }} Provider_Edits_DiscardedInputs */

const zh_provider_edits_discarded = /** @type {(inputs: Provider_Edits_DiscardedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`「${i?.name}」未保存的修改已放弃。`)
};

const zh_tw2_provider_edits_discarded = /** @type {(inputs: Provider_Edits_DiscardedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`「${i?.name}」未儲存的變更已捨棄。`)
};

const en_provider_edits_discarded = /** @type {(inputs: Provider_Edits_DiscardedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Unsaved changes to “${i?.name}” were discarded.`)
};

const ja_provider_edits_discarded = /** @type {(inputs: Provider_Edits_DiscardedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`「${i?.name}」の未保存の変更を破棄しました。`)
};

const ko_provider_edits_discarded = /** @type {(inputs: Provider_Edits_DiscardedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`‘${i?.name}’의 저장되지 않은 변경 사항을 취소했습니다.`)
};

const fr_provider_edits_discarded = /** @type {(inputs: Provider_Edits_DiscardedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Les modifications non enregistrées de « ${i?.name} » ont été abandonnées.`)
};

const de_provider_edits_discarded = /** @type {(inputs: Provider_Edits_DiscardedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Nicht gespeicherte Änderungen an „${i?.name}“ wurden verworfen.`)
};

const es_provider_edits_discarded = /** @type {(inputs: Provider_Edits_DiscardedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Se descartaron los cambios sin guardar de «${i?.name}».`)
};

const ru_provider_edits_discarded = /** @type {(inputs: Provider_Edits_DiscardedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Несохранённые изменения в «${i?.name}» отменены.`)
};

const pt_provider_edits_discarded = /** @type {(inputs: Provider_Edits_DiscardedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`As alterações não salvas em “${i?.name}” foram descartadas.`)
};

const it_provider_edits_discarded = /** @type {(inputs: Provider_Edits_DiscardedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Le modifiche non salvate a «${i?.name}» sono state annullate.`)
};

const ar_provider_edits_discarded = /** @type {(inputs: Provider_Edits_DiscardedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`تم تجاهل التغييرات غير المحفوظة في «${i?.name}».`)
};

/**
* | output |
* | --- |
* | "Unsaved changes to “{name}” were discarded." |
*
* @param {Provider_Edits_DiscardedInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const provider_edits_discarded = /** @type {((inputs: Provider_Edits_DiscardedInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Provider_Edits_DiscardedInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_provider_edits_discarded(inputs)
	if (locale === "zh-TW") return zh_tw2_provider_edits_discarded(inputs)
	if (locale === "en") return en_provider_edits_discarded(inputs)
	if (locale === "ja") return ja_provider_edits_discarded(inputs)
	if (locale === "ko") return ko_provider_edits_discarded(inputs)
	if (locale === "fr") return fr_provider_edits_discarded(inputs)
	if (locale === "de") return de_provider_edits_discarded(inputs)
	if (locale === "es") return es_provider_edits_discarded(inputs)
	if (locale === "ru") return ru_provider_edits_discarded(inputs)
	if (locale === "pt") return pt_provider_edits_discarded(inputs)
	if (locale === "it") return it_provider_edits_discarded(inputs)
	return ar_provider_edits_discarded(inputs)
});