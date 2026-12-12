/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_Note_RenewInputs */

const zh_cache_note_renew = /** @type {(inputs: Cache_Note_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`距写入或上次续期超过 24 小时，再次使用时才会续期。有效期为 1 天时，间隔为 12 小时。`)
};

const zh_tw2_cache_note_renew = /** @type {(inputs: Cache_Note_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`距離寫入或上次續期超過 24 小時，再次使用時才會續期。有效期為 1 天時，間隔為 12 小時。`)
};

const en_cache_note_renew = /** @type {(inputs: Cache_Note_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Using an entry renews it only if more than 24 hours have passed since it was saved or last renewed (12 hours for a one-day duration).`)
};

const ja_cache_note_renew = /** @type {(inputs: Cache_Note_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`保存または前回の延長から 24 時間を超えてから使うと、有効期間が延長されます。有効期間が 1 日の場合は 12 時間が基準です。`)
};

const ko_cache_note_renew = /** @type {(inputs: Cache_Note_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`저장하거나 마지막으로 연장한 후 24시간이 지나서 사용할 때만 유효 기간이 연장됩니다. 유효 기간이 1일이면 기준은 12시간입니다.`)
};

const fr_cache_note_renew = /** @type {(inputs: Cache_Note_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`L’utilisation d’une entrée prolonge sa validité si plus de 24 h se sont écoulées depuis son enregistrement ou sa dernière prolongation (12 h pour une durée d’un jour).`)
};

const de_cache_note_renew = /** @type {(inputs: Cache_Note_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Die Nutzung verlängert die Gültigkeit erst, wenn seit dem Speichern oder der letzten Verlängerung mehr als 24 Stunden vergangen sind (12 Stunden bei einem Tag Laufzeit).`)
};

const es_cache_note_renew = /** @type {(inputs: Cache_Note_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Al usar una entrada, su vigencia solo se renueva si han pasado más de 24 horas desde que se guardó o se renovó por última vez (12 horas si dura un día).`)
};

const ru_cache_note_renew = /** @type {(inputs: Cache_Note_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`При использовании записи срок действия продлевается, только если с момента сохранения или последнего продления прошло больше 24 часов (12 часов при сроке в один день).`)
};

const pt_cache_note_renew = /** @type {(inputs: Cache_Note_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ao usar uma entrada, a validade só é renovada se tiverem passado mais de 24 horas desde que foi guardada ou renovada pela última vez (12 horas se a duração for de um dia).`)
};

const it_cache_note_renew = /** @type {(inputs: Cache_Note_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`L’uso di una voce ne rinnova la validità solo se sono trascorse più di 24 ore dal salvataggio o dall’ultimo rinnovo (12 ore se la durata è di un giorno).`)
};

const ar_cache_note_renew = /** @type {(inputs: Cache_Note_RenewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`لا تتجدد صلاحية العنصر عند استخدامه إلا إذا مرّ أكثر من 24 ساعة على حفظه أو آخر تجديد له (12 ساعة إذا كانت مدة الصلاحية يومًا واحدًا).`)
};

/**
* | output |
* | --- |
* | "Using an entry renews it only if more than 24 hours have passed since it was saved or last renewed (12 hours for a one-day duration)." |
*
* @param {Cache_Note_RenewInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_note_renew = /** @type {((inputs?: Cache_Note_RenewInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_Note_RenewInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_note_renew(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_note_renew(inputs)
	if (locale === "en") return en_cache_note_renew(inputs)
	if (locale === "ja") return ja_cache_note_renew(inputs)
	if (locale === "ko") return ko_cache_note_renew(inputs)
	if (locale === "fr") return fr_cache_note_renew(inputs)
	if (locale === "de") return de_cache_note_renew(inputs)
	if (locale === "es") return es_cache_note_renew(inputs)
	if (locale === "ru") return ru_cache_note_renew(inputs)
	if (locale === "pt") return pt_cache_note_renew(inputs)
	if (locale === "it") return it_cache_note_renew(inputs)
	return ar_cache_note_renew(inputs)
});