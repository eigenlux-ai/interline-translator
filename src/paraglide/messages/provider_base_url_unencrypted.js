/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Provider_Base_Url_UnencryptedInputs */

const zh_provider_base_url_unencrypted = /** @type {(inputs: Provider_Base_Url_UnencryptedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`未加密连接：API 密钥和网页内容将以明文传输。`)
};

const zh_tw2_provider_base_url_unencrypted = /** @type {(inputs: Provider_Base_Url_UnencryptedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`未加密連線：API 金鑰和網頁內容將以明文傳輸。`)
};

const en_provider_base_url_unencrypted = /** @type {(inputs: Provider_Base_Url_UnencryptedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Unencrypted connection: the API key and page text are sent in plain text.`)
};

const ja_provider_base_url_unencrypted = /** @type {(inputs: Provider_Base_Url_UnencryptedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`暗号化されていない接続です。API キーとページのテキストは平文で送信されます。`)
};

const ko_provider_base_url_unencrypted = /** @type {(inputs: Provider_Base_Url_UnencryptedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`암호화되지 않은 연결: API 키와 페이지 내용이 평문으로 전송됩니다.`)
};

const fr_provider_base_url_unencrypted = /** @type {(inputs: Provider_Base_Url_UnencryptedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Connexion non chiffrée : la clé d’API et le texte de la page sont transmis en clair.`)
};

const de_provider_base_url_unencrypted = /** @type {(inputs: Provider_Base_Url_UnencryptedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Unverschlüsselte Verbindung: API-Schlüssel und Seitentext werden im Klartext übertragen.`)
};

const es_provider_base_url_unencrypted = /** @type {(inputs: Provider_Base_Url_UnencryptedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Conexión sin cifrar: la clave de API y el texto de la página se envían en texto sin cifrar.`)
};

const ru_provider_base_url_unencrypted = /** @type {(inputs: Provider_Base_Url_UnencryptedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Незашифрованное соединение: ключ API и текст страницы передаются в открытом виде.`)
};

const pt_provider_base_url_unencrypted = /** @type {(inputs: Provider_Base_Url_UnencryptedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Conexão não criptografada: a chave de API e o texto da página são enviados em texto simples.`)
};

const it_provider_base_url_unencrypted = /** @type {(inputs: Provider_Base_Url_UnencryptedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Connessione non cifrata: la chiave API e il testo della pagina vengono inviati in chiaro.`)
};

const ar_provider_base_url_unencrypted = /** @type {(inputs: Provider_Base_Url_UnencryptedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`اتصال غير مشفّر: يُرسل مفتاح API ونص الصفحة كنص عادي.`)
};

/**
* | output |
* | --- |
* | "Unencrypted connection: the API key and page text are sent in plain text." |
*
* @param {Provider_Base_Url_UnencryptedInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const provider_base_url_unencrypted = /** @type {((inputs?: Provider_Base_Url_UnencryptedInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Provider_Base_Url_UnencryptedInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_provider_base_url_unencrypted(inputs)
	if (locale === "zh-TW") return zh_tw2_provider_base_url_unencrypted(inputs)
	if (locale === "en") return en_provider_base_url_unencrypted(inputs)
	if (locale === "ja") return ja_provider_base_url_unencrypted(inputs)
	if (locale === "ko") return ko_provider_base_url_unencrypted(inputs)
	if (locale === "fr") return fr_provider_base_url_unencrypted(inputs)
	if (locale === "de") return de_provider_base_url_unencrypted(inputs)
	if (locale === "es") return es_provider_base_url_unencrypted(inputs)
	if (locale === "ru") return ru_provider_base_url_unencrypted(inputs)
	if (locale === "pt") return pt_provider_base_url_unencrypted(inputs)
	if (locale === "it") return it_provider_base_url_unencrypted(inputs)
	return ar_provider_base_url_unencrypted(inputs)
});