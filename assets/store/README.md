# Browser store assets

Use `chrome/` as the shared baseline. Other browser directories contain only overrides; do not duplicate shared files. Keep the same locale directories and filenames when adding an override.

| Browser | Directory                       | Contents                                                                             |
| ------- | ------------------------------- | ------------------------------------------------------------------------------------ |
| Chrome  | [chrome/](./chrome/README.md)   | Screenshots, promotional images and listing copy in 12 languages, and source artwork |
| Firefox | [firefox/](./firefox/README.md) | AMO review notes and Firefox overrides                                               |
| Edge    | [edge/](./edge/README.md)       | Edge Add-ons overrides                                                               |
| Safari  | [safari/](./safari/README.md)   | App Store overrides                                                                  |

## Selecting files

1. Check the target browser's directory first. If the same relative path exists there, use that file.
2. Otherwise, use the file from `chrome/`. For example, prefer `firefox/global/listing.txt` for Firefox's English description; fall back to `chrome/global/listing.txt` when no override exists.
3. Select only files required by the target store. Chrome promotional image dimensions and upload fields do not automatically apply to other stores.

Firefox, Edge and Safari currently have no image or listing-copy overrides. Their directories document browser-specific details; Firefox also contains review notes.

[github/social-preview.jpg](./github/social-preview.jpg) is the image GitHub shows when the repository is shared. `pnpm store:render` draws it too; upload it by hand under Settings > General > Social preview.

`pnpm store:check` validates the Chrome baseline and the social preview. `pnpm store:render` writes to `assets/store/chrome/`, and the project READMEs show those screenshots. The override rules above guide upload preparation; nothing merges the browser directories automatically.

Extension submission ZIPs are managed separately from store images. Build archives remain in the Git-ignored `.output/` directory.
