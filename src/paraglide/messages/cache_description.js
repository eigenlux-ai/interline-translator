/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Cache_DescriptionInputs */

const zh_cache_description = /** @type {(inputs: Cache_DescriptionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`已翻译的内容会缓存在本地，再次访问时直接显示，不重复消耗额度。若译文不理想，可在此清除。`)
};

const zh_tw2_cache_description = /** @type {(inputs: Cache_DescriptionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`已翻譯的內容會快取在本機，再次造訪時直接顯示，不重複消耗額度。若譯文不理想，可在此清除。`)
};

const en_cache_description = /** @type {(inputs: Cache_DescriptionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Translations are stored locally so revisited pages appear instantly without using quota again. Clear them here if a translation turns out poorly.`)
};

const ja_cache_description = /** @type {(inputs: Cache_DescriptionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`翻訳結果はローカルに保存され、再訪時にすぐ表示されるため、利用枠を再度消費しません。翻訳結果が思わしくない場合は、ここで削除できます。`)
};

const ko_cache_description = /** @type {(inputs: Cache_DescriptionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`번역 결과는 로컬에 저장되므로 다시 방문할 때 사용량을 추가로 쓰지 않고 바로 표시됩니다. 번역 결과가 만족스럽지 않으면 여기서 삭제할 수 있습니다.`)
};

const fr_cache_description = /** @type {(inputs: Cache_DescriptionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Les traductions sont enregistrées localement : une page déjà visitée s’affiche aussitôt, sans consommer de quota supplémentaire. Effacez-les ici si une traduction ne convient pas.`)
};

const de_cache_description = /** @type {(inputs: Cache_DescriptionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Übersetzungen werden lokal gespeichert, damit erneut besuchte Seiten sofort angezeigt werden, ohne erneut Kontingent zu verbrauchen. Falls eine Übersetzung nicht gelungen ist, können Sie sie hier löschen.`)
};

const es_cache_description = /** @type {(inputs: Cache_DescriptionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Las traducciones se guardan localmente para que las páginas que vuelves a visitar aparezcan al instante sin volver a consumir cuota. Bórralas aquí si alguna traducción no quedó bien.`)
};

const ru_cache_description = /** @type {(inputs: Cache_DescriptionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Переводы хранятся локально, поэтому при повторном открытии страницы отображаются сразу и не расходуют квоту. Если перевод получился неудачным, очистите кэш здесь.`)
};

const pt_cache_description = /** @type {(inputs: Cache_DescriptionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`As traduções são salvas localmente para que páginas revisitadas apareçam imediatamente, sem consumir cota novamente. Limpe-as aqui se alguma tradução não ficar boa.`)
};

const it_cache_description = /** @type {(inputs: Cache_DescriptionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Le traduzioni vengono salvate in locale, così le pagine già visitate appaiono subito senza consumare ulteriore quota. Se una traduzione non è soddisfacente, cancellala qui.`)
};

const ar_cache_description = /** @type {(inputs: Cache_DescriptionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`تُخزَّن الترجمات محليًا لتظهر الصفحات التي تعود إليها فورًا دون استهلاك الحصة مجددًا. يمكنك مسحها من هنا إذا لم تكن الترجمة مرضية.`)
};

/**
* | output |
* | --- |
* | "Translations are stored locally so revisited pages appear instantly without using quota again. Clear them here if a translation turns out poorly." |
*
* @param {Cache_DescriptionInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const cache_description = /** @type {((inputs?: Cache_DescriptionInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cache_DescriptionInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_cache_description(inputs)
	if (locale === "zh-TW") return zh_tw2_cache_description(inputs)
	if (locale === "en") return en_cache_description(inputs)
	if (locale === "ja") return ja_cache_description(inputs)
	if (locale === "ko") return ko_cache_description(inputs)
	if (locale === "fr") return fr_cache_description(inputs)
	if (locale === "de") return de_cache_description(inputs)
	if (locale === "es") return es_cache_description(inputs)
	if (locale === "ru") return ru_cache_description(inputs)
	if (locale === "pt") return pt_cache_description(inputs)
	if (locale === "it") return it_cache_description(inputs)
	return ar_cache_description(inputs)
});