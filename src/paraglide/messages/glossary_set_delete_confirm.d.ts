/**
* | output |
* | --- |
* | "Delete “{name}” and all its entries? Entries to delete: {count}." |
*
* @param {Glossary_Set_Delete_ConfirmInputs} inputs
* @param {{ locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar" }} options
* @returns {LocalizedString}
*/
export const glossary_set_delete_confirm: ((inputs: Glossary_Set_Delete_ConfirmInputs, options?: {
    locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar";
}) => LocalizedString) & import("../runtime.js").MessageMetadata<Glossary_Set_Delete_ConfirmInputs, {
    locale?: "zh" | "zh-TW" | "en" | "ja" | "ko" | "fr" | "de" | "es" | "ru" | "pt" | "it" | "ar";
}, {}>;
export type LocalizedString = import("../runtime.js").LocalizedString;
export type Glossary_Set_Delete_ConfirmInputs = {
    name: NonNullable<unknown>;
    count: NonNullable<unknown>;
};
