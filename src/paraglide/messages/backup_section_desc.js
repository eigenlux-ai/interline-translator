/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Backup_Section_DescInputs */

const zh_backup_section_desc = /** @type {(inputs: Backup_Section_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`将设置导出为 JSON 文件，默认不包含 API 密钥、自定义请求头和引擎地址中的查询参数；也可从文件恢复设置。`)
};

const zh_tw2_backup_section_desc = /** @type {(inputs: Backup_Section_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`將設定匯出為 JSON 檔案，預設不包含 API 金鑰、自訂請求標頭和引擎網址中的查詢參數；也可從檔案還原設定。`)
};

const en_backup_section_desc = /** @type {(inputs: Backup_Section_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Export your settings to a JSON file — API keys, custom headers and engine address query parameters are left out by default — or restore from one.`)
};

const ja_backup_section_desc = /** @type {(inputs: Backup_Section_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`設定を JSON ファイルにエクスポート、またはファイルから復元します。API キー、カスタムヘッダー、エンジンのアドレスのクエリパラメーターは既定では含まれません。`)
};

const ko_backup_section_desc = /** @type {(inputs: Backup_Section_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`설정을 JSON 파일로 내보내거나 파일에서 복원합니다. API 키, 사용자 지정 헤더, 엔진 주소의 쿼리 매개변수는 기본적으로 제외됩니다.`)
};

const fr_backup_section_desc = /** @type {(inputs: Backup_Section_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Exportez vos paramètres dans un fichier JSON ou restaurez-les depuis un fichier. Les clés d’API, les en-têtes personnalisés et les paramètres de requête des adresses de moteur sont exclus par défaut.`)
};

const de_backup_section_desc = /** @type {(inputs: Backup_Section_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Exportieren Sie Ihre Einstellungen als JSON-Datei oder stellen Sie sie daraus wieder her. API-Schlüssel, benutzerdefinierte Header und Abfrageparameter in Engine-Adressen werden standardmäßig weggelassen.`)
};

const es_backup_section_desc = /** @type {(inputs: Backup_Section_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Exporta tus ajustes a un archivo JSON o restáuralos desde uno. Las claves de API, los encabezados personalizados y los parámetros de consulta de las direcciones de los motores se omiten de forma predeterminada.`)
};

const ru_backup_section_desc = /** @type {(inputs: Backup_Section_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Экспортируйте настройки в файл JSON или восстановите их из файла. Ключи API, пользовательские заголовки и параметры запроса в адресах движков по умолчанию не включаются.`)
};

const pt_backup_section_desc = /** @type {(inputs: Backup_Section_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Exporte suas configurações para um arquivo JSON ou restaure-as a partir de um. Chaves de API, cabeçalhos personalizados e parâmetros de consulta dos endereços dos mecanismos ficam de fora por padrão.`)
};

const it_backup_section_desc = /** @type {(inputs: Backup_Section_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Esporta le impostazioni in un file JSON o ripristinale da un file. Chiavi API, intestazioni personalizzate e parametri di query negli indirizzi dei motori sono esclusi per impostazione predefinita.`)
};

const ar_backup_section_desc = /** @type {(inputs: Backup_Section_DescInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`صدّر إعداداتك إلى ملف JSON أو استعِدها منه. تُستبعد مفاتيح API والترويسات المخصّصة ومعلمات الاستعلام في عناوين المحرّكات افتراضيًا.`)
};

/**
* | output |
* | --- |
* | "Export your settings to a JSON file — API keys, custom headers and engine address query parameters are left out by default — or restore from one." |
*
* @param {Backup_Section_DescInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const backup_section_desc = /** @type {((inputs?: Backup_Section_DescInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Backup_Section_DescInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_backup_section_desc(inputs)
	if (locale === "zh-TW") return zh_tw2_backup_section_desc(inputs)
	if (locale === "en") return en_backup_section_desc(inputs)
	if (locale === "ja") return ja_backup_section_desc(inputs)
	if (locale === "ko") return ko_backup_section_desc(inputs)
	if (locale === "fr") return fr_backup_section_desc(inputs)
	if (locale === "de") return de_backup_section_desc(inputs)
	if (locale === "es") return es_backup_section_desc(inputs)
	if (locale === "ru") return ru_backup_section_desc(inputs)
	if (locale === "pt") return pt_backup_section_desc(inputs)
	if (locale === "it") return it_backup_section_desc(inputs)
	return ar_backup_section_desc(inputs)
});