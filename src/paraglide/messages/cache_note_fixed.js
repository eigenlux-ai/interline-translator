/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_Note_FixedInputs */

const zh_cache_note_fixed = /** @type {(inputs: Cache_Note_FixedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`每条缓存从写入起计算有效期，使用不会续期。`)
};

const zh_tw2_cache_note_fixed = /** @type {(inputs: Cache_Note_FixedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`每筆快取從寫入起計算有效期，使用不會續期。`)
};

const en_cache_note_fixed = /** @type {(inputs: Cache_Note_FixedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Each entry expires a fixed time after it is written; using it does not extend it.`)
};

const ja_cache_note_fixed = /** @type {(inputs: Cache_Note_FixedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`各キャッシュの有効期間は保存時点から計算され、使用しても延長されません。`)
};

const ko_cache_note_fixed = /** @type {(inputs: Cache_Note_FixedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`각 캐시의 유효 기간은 저장 시점부터 계산되며 사용해도 연장되지 않습니다.`)
};

const fr_cache_note_fixed = /** @type {(inputs: Cache_Note_FixedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Chaque entrée expire un délai fixe après son enregistrement ; l’utiliser ne la prolonge pas.`)
};

const de_cache_note_fixed = /** @type {(inputs: Cache_Note_FixedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Jeder Eintrag läuft eine feste Zeit nach dem Speichern ab; Nutzung verlängert ihn nicht.`)
};

const es_cache_note_fixed = /** @type {(inputs: Cache_Note_FixedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cada entrada caduca un tiempo fijo después de guardarse; usarla no la prolonga.`)
};

const ru_cache_note_fixed = /** @type {(inputs: Cache_Note_FixedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Каждая запись истекает через фиксированный срок после сохранения; использование его не продлевает.`)
};

const pt_cache_note_fixed = /** @type {(inputs: Cache_Note_FixedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cada entrada expira um tempo fixo depois de guardada; usá-la não a prolonga.`)
};

const it_cache_note_fixed = /** @type {(inputs: Cache_Note_FixedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ogni voce scade dopo un tempo fisso dal salvataggio; usarla non la prolunga.`)
};

const ar_cache_note_fixed = /** @type {(inputs: Cache_Note_FixedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`تنتهي صلاحية كل عنصر بعد مدة ثابتة من حفظه، ولا يمددها الاستخدام.`)
};

/**
* | output |
* | --- |
* | "Each entry expires a fixed time after it is written; using it does not extend it." |
*
* @param {Cache_Note_FixedInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_note_fixed = /** @type {((inputs?: Cache_Note_FixedInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_Note_FixedInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_note_fixed(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_note_fixed(inputs)
	if (locale === "en") return en_cache_note_fixed(inputs)
	if (locale === "ja") return ja_cache_note_fixed(inputs)
	if (locale === "ko") return ko_cache_note_fixed(inputs)
	if (locale === "fr") return fr_cache_note_fixed(inputs)
	if (locale === "de") return de_cache_note_fixed(inputs)
	if (locale === "es") return es_cache_note_fixed(inputs)
	if (locale === "ru") return ru_cache_note_fixed(inputs)
	if (locale === "pt") return pt_cache_note_fixed(inputs)
	if (locale === "it") return it_cache_note_fixed(inputs)
	return ar_cache_note_fixed(inputs)
});