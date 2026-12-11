/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Backup_Drafts_Check_InterruptedInputs */

const zh_backup_drafts_check_interrupted = /** @type {(inputs: Backup_Drafts_Check_InterruptedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`检查未完成，引擎仍待验证，请重试。`)
};

const zh_tw2_backup_drafts_check_interrupted = /** @type {(inputs: Backup_Drafts_Check_InterruptedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`檢查未完成，引擎仍待驗證，請重試。`)
};

const en_backup_drafts_check_interrupted = /** @type {(inputs: Backup_Drafts_Check_InterruptedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The check did not finish. The engines still need validation; try again.`)
};

const ja_backup_drafts_check_interrupted = /** @type {(inputs: Backup_Drafts_Check_InterruptedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`チェックが完了しませんでした。エンジンは未検証のままです。もう一度お試しください。`)
};

const ko_backup_drafts_check_interrupted = /** @type {(inputs: Backup_Drafts_Check_InterruptedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`확인이 완료되지 않았습니다. 엔진은 아직 검증이 필요합니다. 다시 시도하세요.`)
};

const fr_backup_drafts_check_interrupted = /** @type {(inputs: Backup_Drafts_Check_InterruptedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`La vérification n’a pas abouti. Les moteurs doivent toujours être vérifiés ; réessayez.`)
};

const de_backup_drafts_check_interrupted = /** @type {(inputs: Backup_Drafts_Check_InterruptedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Die Prüfung wurde nicht abgeschlossen. Die Engines müssen noch überprüft werden; versuche es erneut.`)
};

const es_backup_drafts_check_interrupted = /** @type {(inputs: Backup_Drafts_Check_InterruptedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`La comprobación no terminó. Los motores siguen pendientes de validación; inténtalo de nuevo.`)
};

const ru_backup_drafts_check_interrupted = /** @type {(inputs: Backup_Drafts_Check_InterruptedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Проверка не завершилась. Движки по-прежнему требуют проверки; попробуйте ещё раз.`)
};

const pt_backup_drafts_check_interrupted = /** @type {(inputs: Backup_Drafts_Check_InterruptedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`A verificação não foi concluída. Os mecanismos ainda precisam de validação; tente novamente.`)
};

const it_backup_drafts_check_interrupted = /** @type {(inputs: Backup_Drafts_Check_InterruptedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Il controllo non è stato completato. I motori devono ancora essere verificati; riprova.`)
};

const ar_backup_drafts_check_interrupted = /** @type {(inputs: Backup_Drafts_Check_InterruptedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`لم يكتمل الفحص. لا تزال المحرّكات بحاجة إلى التحقق؛ حاول مرة أخرى.`)
};

/**
* | output |
* | --- |
* | "The check did not finish. The engines still need validation; try again." |
*
* @param {Backup_Drafts_Check_InterruptedInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const backup_drafts_check_interrupted = /** @type {((inputs?: Backup_Drafts_Check_InterruptedInputs, options?: { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Backup_Drafts_Check_InterruptedInputs, { locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "zh") return zh_backup_drafts_check_interrupted(inputs)
	if (locale === "zh-TW") return zh_tw2_backup_drafts_check_interrupted(inputs)
	if (locale === "en") return en_backup_drafts_check_interrupted(inputs)
	if (locale === "ja") return ja_backup_drafts_check_interrupted(inputs)
	if (locale === "ko") return ko_backup_drafts_check_interrupted(inputs)
	if (locale === "fr") return fr_backup_drafts_check_interrupted(inputs)
	if (locale === "de") return de_backup_drafts_check_interrupted(inputs)
	if (locale === "es") return es_backup_drafts_check_interrupted(inputs)
	if (locale === "ru") return ru_backup_drafts_check_interrupted(inputs)
	if (locale === "pt") return pt_backup_drafts_check_interrupted(inputs)
	if (locale === "it") return it_backup_drafts_check_interrupted(inputs)
	return ar_backup_drafts_check_interrupted(inputs)
});