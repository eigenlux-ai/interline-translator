/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Input_Not_KeptInputs */

const zh_input_not_kept = /** @type {(inputs: Input_Not_KeptInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`内容含有无法保留的图片或其他元素，未作改动。`)
};

const zh_tw2_input_not_kept = /** @type {(inputs: Input_Not_KeptInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`內容含有無法保留的圖片或其他元素，未作變更。`)
};

const en_input_not_kept = /** @type {(inputs: Input_Not_KeptInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Images or other elements here can’t be kept. Your text is unchanged.`)
};

const ja_input_not_kept = /** @type {(inputs: Input_Not_KeptInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`保持できない画像などの要素が含まれています。原文はそのままです`)
};

const ko_input_not_kept = /** @type {(inputs: Input_Not_KeptInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`유지할 수 없는 이미지 등의 요소가 있습니다. 원문은 그대로입니다`)
};

const fr_input_not_kept = /** @type {(inputs: Input_Not_KeptInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Des images ou d’autres éléments ne peuvent pas être conservés — votre texte est intact`)
};

const de_input_not_kept = /** @type {(inputs: Input_Not_KeptInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Bilder oder andere Elemente können nicht erhalten werden — Ihr Text bleibt unberührt`)
};

const es_input_not_kept = /** @type {(inputs: Input_Not_KeptInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Hay imágenes u otros elementos que no se pueden conservar: tu texto está intacto`)
};

const ru_input_not_kept = /** @type {(inputs: Input_Not_KeptInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Изображения или другие элементы нельзя сохранить — ваш текст не тронут`)
};

const pt_input_not_kept = /** @type {(inputs: Input_Not_KeptInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Há imagens ou outros elementos que não podem ser mantidos — o seu texto está intacto`)
};

const it_input_not_kept = /** @type {(inputs: Input_Not_KeptInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Immagini o altri elementi non possono essere conservati — il tuo testo è intatto`)
};

const ar_input_not_kept = /** @type {(inputs: Input_Not_KeptInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`تتعذّر المحافظة على الصور أو العناصر الأخرى — نصّك كما هو`)
};

/**
* | output |
* | --- |
* | "Images or other elements here can’t be kept. Your text is unchanged." |
*
* @param {Input_Not_KeptInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const input_not_kept = /** @type {((inputs?: Input_Not_KeptInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Input_Not_KeptInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_input_not_kept(inputs)
	if (locale === "zh-TW") return zh_tw2_input_not_kept(inputs)
	if (locale === "en") return en_input_not_kept(inputs)
	if (locale === "ja") return ja_input_not_kept(inputs)
	if (locale === "ko") return ko_input_not_kept(inputs)
	if (locale === "fr") return fr_input_not_kept(inputs)
	if (locale === "de") return de_input_not_kept(inputs)
	if (locale === "es") return es_input_not_kept(inputs)
	if (locale === "ru") return ru_input_not_kept(inputs)
	if (locale === "pt") return pt_input_not_kept(inputs)
	if (locale === "it") return it_input_not_kept(inputs)
	return ar_input_not_kept(inputs)
});