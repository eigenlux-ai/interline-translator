/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Backup_Http_WarningInputs */

const zh_backup_http_warning = /** @type {(inputs: Backup_Http_WarningInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`以下服务器使用未加密的连接。验证时发送的 API 密钥可能被他人截获。`)
};

const zh_tw2_backup_http_warning = /** @type {(inputs: Backup_Http_WarningInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`以下伺服器使用未加密的連線。驗證時傳送的 API 金鑰可能遭他人攔截。`)
};

const en_backup_http_warning = /** @type {(inputs: Backup_Http_WarningInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`These servers use unencrypted connections. Anyone on the network could read API keys sent during validation.`)
};

const ja_backup_http_warning = /** @type {(inputs: Backup_Http_WarningInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`以下のサーバーとの通信は暗号化されません。検証時に送信される API キーが第三者に読み取られるおそれがあります。`)
};

const ko_backup_http_warning = /** @type {(inputs: Backup_Http_WarningInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`다음 서버는 암호화되지 않은 연결을 사용합니다. 검증 중 전송되는 API 키가 노출될 수 있습니다.`)
};

const fr_backup_http_warning = /** @type {(inputs: Backup_Http_WarningInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ces serveurs utilisent des connexions non chiffrées. Les clés d’API envoyées lors de la validation peuvent être interceptées.`)
};

const de_backup_http_warning = /** @type {(inputs: Backup_Http_WarningInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Die Verbindungen zu diesen Servern sind unverschlüsselt. Bei der Überprüfung gesendete API-Schlüssel können mitgelesen werden.`)
};

const es_backup_http_warning = /** @type {(inputs: Backup_Http_WarningInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Estos servidores usan conexiones sin cifrar. Las claves de API enviadas durante la validación podrían ser interceptadas.`)
};

const ru_backup_http_warning = /** @type {(inputs: Backup_Http_WarningInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Соединения с этими серверами не зашифрованы. Ключи API, отправленные при проверке, могут быть перехвачены.`)
};

const pt_backup_http_warning = /** @type {(inputs: Backup_Http_WarningInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Estes servidores usam conexões sem criptografia. As chaves de API enviadas durante a validação podem ser interceptadas.`)
};

const it_backup_http_warning = /** @type {(inputs: Backup_Http_WarningInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Questi server usano connessioni non cifrate. Le chiavi API inviate durante la convalida potrebbero essere intercettate.`)
};

const ar_backup_http_warning = /** @type {(inputs: Backup_Http_WarningInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`تستخدم هذه الخوادم اتصالات غير مشفّرة. قد يتمكّن الآخرون من قراءة مفاتيح API المُرسلة أثناء التحقّق.`)
};

/**
* | output |
* | --- |
* | "These servers use unencrypted connections. Anyone on the network could read API keys sent during validation." |
*
* @param {Backup_Http_WarningInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const backup_http_warning = /** @type {((inputs?: Backup_Http_WarningInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Backup_Http_WarningInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_backup_http_warning(inputs)
	if (locale === "zh-TW") return zh_tw2_backup_http_warning(inputs)
	if (locale === "en") return en_backup_http_warning(inputs)
	if (locale === "ja") return ja_backup_http_warning(inputs)
	if (locale === "ko") return ko_backup_http_warning(inputs)
	if (locale === "fr") return fr_backup_http_warning(inputs)
	if (locale === "de") return de_backup_http_warning(inputs)
	if (locale === "es") return es_backup_http_warning(inputs)
	if (locale === "ru") return ru_backup_http_warning(inputs)
	if (locale === "pt") return pt_backup_http_warning(inputs)
	if (locale === "it") return it_backup_http_warning(inputs)
	return ar_backup_http_warning(inputs)
});