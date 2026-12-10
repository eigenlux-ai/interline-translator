/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_Confirm_ShortenInputs */

const zh_cache_confirm_shorten = /** @type {(inputs: Cache_Confirm_ShortenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`缩短缓存时长会删除超出新时长的缓存。`)
};

const zh_tw2_cache_confirm_shorten = /** @type {(inputs: Cache_Confirm_ShortenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`縮短快取時長會刪除超出新時長的快取。`)
};

const en_cache_confirm_shorten = /** @type {(inputs: Cache_Confirm_ShortenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`A shorter duration deletes entries older than the new limit.`)
};

const ja_cache_confirm_shorten = /** @type {(inputs: Cache_Confirm_ShortenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`保持期間を短くすると、新しい期間を超えたキャッシュが削除されます。`)
};

const ko_cache_confirm_shorten = /** @type {(inputs: Cache_Confirm_ShortenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`보관 기간을 줄이면 새 기간을 넘은 캐시가 삭제됩니다.`)
};

const fr_cache_confirm_shorten = /** @type {(inputs: Cache_Confirm_ShortenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Une durée plus courte supprime les entrées qui dépassent la nouvelle limite.`)
};

const de_cache_confirm_shorten = /** @type {(inputs: Cache_Confirm_ShortenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Eine kürzere Dauer löscht Einträge, die älter als die neue Grenze sind.`)
};

const es_cache_confirm_shorten = /** @type {(inputs: Cache_Confirm_ShortenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Una duración más corta borra las entradas que superan el nuevo límite.`)
};

const ru_cache_confirm_shorten = /** @type {(inputs: Cache_Confirm_ShortenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Более короткий срок удалит записи старше нового предела.`)
};

const pt_cache_confirm_shorten = /** @type {(inputs: Cache_Confirm_ShortenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uma duração mais curta elimina as entradas que ultrapassam o novo limite.`)
};

const it_cache_confirm_shorten = /** @type {(inputs: Cache_Confirm_ShortenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Una durata più breve elimina le voci oltre il nuovo limite.`)
};

const ar_cache_confirm_shorten = /** @type {(inputs: Cache_Confirm_ShortenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`تؤدي المدة الأقصر إلى حذف العناصر التي تتجاوز الحد الجديد.`)
};

/**
* | output |
* | --- |
* | "A shorter duration deletes entries older than the new limit." |
*
* @param {Cache_Confirm_ShortenInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_confirm_shorten = /** @type {((inputs?: Cache_Confirm_ShortenInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_Confirm_ShortenInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_confirm_shorten(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_confirm_shorten(inputs)
	if (locale === "en") return en_cache_confirm_shorten(inputs)
	if (locale === "ja") return ja_cache_confirm_shorten(inputs)
	if (locale === "ko") return ko_cache_confirm_shorten(inputs)
	if (locale === "fr") return fr_cache_confirm_shorten(inputs)
	if (locale === "de") return de_cache_confirm_shorten(inputs)
	if (locale === "es") return es_cache_confirm_shorten(inputs)
	if (locale === "ru") return ru_cache_confirm_shorten(inputs)
	if (locale === "pt") return pt_cache_confirm_shorten(inputs)
	if (locale === "it") return it_cache_confirm_shorten(inputs)
	return ar_cache_confirm_shorten(inputs)
});