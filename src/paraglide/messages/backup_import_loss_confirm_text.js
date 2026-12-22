/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Backup_Import_Loss_Confirm_TextInputs */

const zh_backup_import_loss_confirm_text = /** @type {(inputs: Backup_Import_Loss_Confirm_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`此文件缺少为以下引擎保存的 API 密钥、自定义请求头或地址查询参数，导入后这些凭据将被永久清除。如需保留，请先使用“包含凭据导出”。`)
};

const zh_tw2_backup_import_loss_confirm_text = /** @type {(inputs: Backup_Import_Loss_Confirm_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`此檔案缺少為以下引擎儲存的 API 金鑰、自訂請求標頭或網址查詢參數，匯入後這些憑證將永久清除。如需保留，請先使用「包含憑證匯出」。`)
};

const en_backup_import_loss_confirm_text = /** @type {(inputs: Backup_Import_Loss_Confirm_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This file is missing API keys, custom headers or address query parameters saved for the engines below. Importing permanently removes them. To keep a copy, use “Export with credentials” first.`)
};

const ja_backup_import_loss_confirm_text = /** @type {(inputs: Backup_Import_Loss_Confirm_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`このファイルには、以下のエンジンに保存されている API キー、カスタムヘッダー、またはアドレスのクエリパラメーターが含まれていません。読み込むと、これらは完全に削除されます。残したい場合は、先に「認証情報を含めてエクスポート」を実行してください。`)
};

const ko_backup_import_loss_confirm_text = /** @type {(inputs: Backup_Import_Loss_Confirm_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`이 파일에는 아래 엔진에 저장된 API 키, 사용자 지정 헤더 또는 주소의 쿼리 매개변수가 없습니다. 가져오면 해당 정보가 영구적으로 삭제됩니다. 보관하려면 먼저 ‘인증 정보 포함 내보내기’를 사용하세요.`)
};

const fr_backup_import_loss_confirm_text = /** @type {(inputs: Backup_Import_Loss_Confirm_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Il manque dans ce fichier des clés d’API, des en-têtes personnalisés ou des paramètres de requête d’adresse enregistrés pour les moteurs ci-dessous. L’importation les supprimera définitivement. Pour les conserver, utilisez d’abord « Exporter avec les identifiants ».`)
};

const de_backup_import_loss_confirm_text = /** @type {(inputs: Backup_Import_Loss_Confirm_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`In dieser Datei fehlen API-Schlüssel, benutzerdefinierte Header oder Abfrageparameter der Adresse, die für die folgenden Engines gespeichert sind. Beim Import werden sie endgültig gelöscht. Um sie zu behalten, verwenden Sie zuerst „Mit Zugangsdaten exportieren“.`)
};

const es_backup_import_loss_confirm_text = /** @type {(inputs: Backup_Import_Loss_Confirm_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`A este archivo le faltan claves de API, encabezados personalizados o parámetros de consulta de la dirección guardados para los motores siguientes. Al importarlo, se eliminarán de forma permanente. Para conservarlos, usa primero «Exportar con credenciales».`)
};

const ru_backup_import_loss_confirm_text = /** @type {(inputs: Backup_Import_Loss_Confirm_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`В этом файле нет ключей API, пользовательских заголовков или параметров запроса в адресе, сохранённых для перечисленных ниже движков. При импорте они будут безвозвратно удалены. Чтобы сохранить их, сначала используйте «Экспорт с учётными данными».`)
};

const pt_backup_import_loss_confirm_text = /** @type {(inputs: Backup_Import_Loss_Confirm_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Faltam neste arquivo chaves de API, cabeçalhos personalizados ou parâmetros de consulta do endereço salvos para os mecanismos abaixo. A importação os excluirá permanentemente. Para mantê-los, use primeiro “Exportar com credenciais”.`)
};

const it_backup_import_loss_confirm_text = /** @type {(inputs: Backup_Import_Loss_Confirm_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`In questo file mancano chiavi API, intestazioni personalizzate o parametri di query dell’indirizzo salvati per i motori seguenti. L’importazione li eliminerà definitivamente. Per conservarli, usa prima «Esporta con credenziali».`)
};

const ar_backup_import_loss_confirm_text = /** @type {(inputs: Backup_Import_Loss_Confirm_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`يفتقد هذا الملف مفاتيح API أو ترويسات مخصّصة أو معلمات استعلام في العنوان محفوظة للمحرّكات أدناه. سيؤدي الاستيراد إلى حذفها نهائيًا. للاحتفاظ بها، استخدم أولًا «تصدير مع بيانات الاعتماد».`)
};

/**
* | output |
* | --- |
* | "This file is missing API keys, custom headers or address query parameters saved for the engines below. Importing permanently removes them. To keep a copy, us..." |
*
* @param {Backup_Import_Loss_Confirm_TextInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const backup_import_loss_confirm_text = /** @type {((inputs?: Backup_Import_Loss_Confirm_TextInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Backup_Import_Loss_Confirm_TextInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_backup_import_loss_confirm_text(inputs)
	if (locale === "zh-TW") return zh_tw2_backup_import_loss_confirm_text(inputs)
	if (locale === "en") return en_backup_import_loss_confirm_text(inputs)
	if (locale === "ja") return ja_backup_import_loss_confirm_text(inputs)
	if (locale === "ko") return ko_backup_import_loss_confirm_text(inputs)
	if (locale === "fr") return fr_backup_import_loss_confirm_text(inputs)
	if (locale === "de") return de_backup_import_loss_confirm_text(inputs)
	if (locale === "es") return es_backup_import_loss_confirm_text(inputs)
	if (locale === "ru") return ru_backup_import_loss_confirm_text(inputs)
	if (locale === "pt") return pt_backup_import_loss_confirm_text(inputs)
	if (locale === "it") return it_backup_import_loss_confirm_text(inputs)
	return ar_backup_import_loss_confirm_text(inputs)
});