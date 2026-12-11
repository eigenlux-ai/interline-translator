/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Backup_Export_Keys_Confirm_TextInputs */

const zh_backup_export_keys_confirm_text = /** @type {(inputs: Backup_Export_Keys_Confirm_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`导出的 JSON 文件会包含明文 API 密钥、自定义请求头和完整的引擎地址（含查询参数）。仅用于在你自己的可信设备间迁移，请勿分享或上传此文件。`)
};

const zh_tw2_backup_export_keys_confirm_text = /** @type {(inputs: Backup_Export_Keys_Confirm_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`匯出的 JSON 檔案會包含明文 API 金鑰、自訂請求標頭和完整的引擎網址（含查詢參數）。僅用於在你自己的可信裝置間轉移，請勿分享或上傳此檔案。`)
};

const en_backup_export_keys_confirm_text = /** @type {(inputs: Backup_Export_Keys_Confirm_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The exported JSON file will contain your API keys, custom headers and full engine addresses (including query parameters) in plain text. Use this only to move between your own trusted devices — never share or upload the file.`)
};

const ja_backup_export_keys_confirm_text = /** @type {(inputs: Backup_Export_Keys_Confirm_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`エクスポートする JSON ファイルには、API キー、カスタムヘッダー、クエリパラメーターを含む完全なエンジンのアドレスが平文で含まれます。ご自身の信頼できる端末間での移行にのみ使用し、共有やアップロードはしないでください。`)
};

const ko_backup_export_keys_confirm_text = /** @type {(inputs: Backup_Export_Keys_Confirm_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`내보낸 JSON 파일에는 API 키, 사용자 지정 헤더, 쿼리 매개변수를 포함한 전체 엔진 주소가 평문으로 들어 있습니다. 본인의 신뢰할 수 있는 기기 간 이동에만 사용하고 파일을 공유하거나 업로드하지 마세요.`)
};

const fr_backup_export_keys_confirm_text = /** @type {(inputs: Backup_Export_Keys_Confirm_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Le fichier JSON exporté contiendra en clair vos clés d’API, vos en-têtes personnalisés et les adresses complètes des moteurs (paramètres de requête compris). Utilisez-le uniquement pour passer d’un de vos appareils de confiance à un autre ; ne partagez ni ne téléversez jamais ce fichier.`)
};

const de_backup_export_keys_confirm_text = /** @type {(inputs: Backup_Export_Keys_Confirm_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Die exportierte JSON-Datei enthält Ihre API-Schlüssel, benutzerdefinierten Header und vollständigen Engine-Adressen (einschließlich Abfrageparametern) im Klartext. Verwenden Sie sie nur zur Übertragung zwischen Ihren eigenen vertrauenswürdigen Geräten. Teilen Sie die Datei nicht und laden Sie sie nicht hoch.`)
};

const es_backup_export_keys_confirm_text = /** @type {(inputs: Backup_Export_Keys_Confirm_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`El archivo JSON exportado contendrá en texto sin cifrar tus claves de API, encabezados personalizados y las direcciones completas de los motores (incluidos los parámetros de consulta). Úsalo solo para pasar entre tus propios dispositivos de confianza; nunca compartas ni subas el archivo.`)
};

const ru_backup_export_keys_confirm_text = /** @type {(inputs: Backup_Export_Keys_Confirm_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Экспортированный файл JSON будет содержать в открытом виде ключи API, пользовательские заголовки и полные адреса движков (включая параметры запроса). Используйте его только для переноса между своими доверенными устройствами; никогда не передавайте и не загружайте этот файл.`)
};

const pt_backup_export_keys_confirm_text = /** @type {(inputs: Backup_Export_Keys_Confirm_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`O arquivo JSON exportado conterá em texto simples suas chaves de API, cabeçalhos personalizados e os endereços completos dos mecanismos (incluindo parâmetros de consulta). Use-o apenas para migrar entre seus próprios dispositivos confiáveis; nunca compartilhe nem envie o arquivo.`)
};

const it_backup_export_keys_confirm_text = /** @type {(inputs: Backup_Export_Keys_Confirm_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Il file JSON esportato conterrà in chiaro le chiavi API, le intestazioni personalizzate e gli indirizzi completi dei motori (parametri di query inclusi). Usalo solo per spostarti tra i tuoi dispositivi attendibili: non condividere né caricare mai il file.`)
};

const ar_backup_export_keys_confirm_text = /** @type {(inputs: Backup_Export_Keys_Confirm_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`سيحتوي ملف JSON المُصدَّر على مفاتيح API والترويسات المخصّصة والعناوين الكاملة للمحرّكات (بما فيها معلمات الاستعلام) كنص عادي. استخدمه فقط للانتقال بين أجهزتك الموثوقة، ولا تشاركه أو ترفعه أبدًا.`)
};

/**
* | output |
* | --- |
* | "The exported JSON file will contain your API keys, custom headers and full engine addresses (including query parameters) in plain text. Use this only to move..." |
*
* @param {Backup_Export_Keys_Confirm_TextInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const backup_export_keys_confirm_text = /** @type {((inputs?: Backup_Export_Keys_Confirm_TextInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Backup_Export_Keys_Confirm_TextInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_backup_export_keys_confirm_text(inputs)
	if (locale === "zh-TW") return zh_tw2_backup_export_keys_confirm_text(inputs)
	if (locale === "en") return en_backup_export_keys_confirm_text(inputs)
	if (locale === "ja") return ja_backup_export_keys_confirm_text(inputs)
	if (locale === "ko") return ko_backup_export_keys_confirm_text(inputs)
	if (locale === "fr") return fr_backup_export_keys_confirm_text(inputs)
	if (locale === "de") return de_backup_export_keys_confirm_text(inputs)
	if (locale === "es") return es_backup_export_keys_confirm_text(inputs)
	if (locale === "ru") return ru_backup_export_keys_confirm_text(inputs)
	if (locale === "pt") return pt_backup_export_keys_confirm_text(inputs)
	if (locale === "it") return it_backup_export_keys_confirm_text(inputs)
	return ar_backup_export_keys_confirm_text(inputs)
});