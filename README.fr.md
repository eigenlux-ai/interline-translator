<p align="center" dir="ltr">
  <a href="./README.zh-CN.md">简体中文</a> ·
  <a href="./README.zh-TW.md">繁體中文</a> ·
  <a href="./README.md">English</a> ·
  <a href="./README.ja.md">日本語</a> ·
  <a href="./README.ko.md">한국어</a> ·
  <strong>Français</strong> ·
  <a href="./README.de.md">Deutsch</a> ·
  <a href="./README.es.md">Español</a> ·
  <a href="./README.ru.md">Русский</a> ·
  <a href="./README.pt.md">Português</a> ·
  <a href="./README.it.md">Italiano</a> ·
  <a href="./README.ar.md">العربية</a>
</p>

# Interline · 行间

Interline est une extension open source pour Chrome et Firefox. Elle affiche chaque traduction sous le paragraphe d’origine. Vous pouvez aussi consulter une expression, traduire une réponse avant de l’envoyer ou regarder YouTube avec des sous-titres bilingues.

**[Pour Chrome](https://chromewebstore.google.com/detail/mcefogikngeheopmdmaapfgpnnlgcoid?hl=fr)** · **[Pour Firefox](https://addons.mozilla.org/fr/firefox/addon/interline-%E8%A1%8C%E9%97%B4/)** · [Site web](https://eigenlux-ai.github.io/interline-translator/fr/?lang=fr) · [Code source](https://github.com/eigenlux-ai/interline-translator)

Chrome 116+ · Firefox 140+ (ordinateur) · [Licence MIT](./LICENSE)

## Premiers pas

Choisissez votre langue de lecture et votre moteur de traduction depuis l’icône d’Interline dans la barre d’outils du navigateur. Ouvrez un article et appuyez sur **Alt+T**, ou utilisez le bouton flottant ou le menu contextuel. Le moteur intégré Google Traduction fonctionne en ligne sans clé API.

![Interface d’Interline affichant des paragraphes en anglais suivis de leur traduction en français](./assets/store/chrome/fr/screenshot-1-read.jpg)

## Quatre façons de traduire

| Essayer la démo                                                                               | Dans l’extension                                                                                                                                                                                                                                               |
| --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Pages web](https://eigenlux-ai.github.io/interline-translator/fr/?lang=fr#panel-0)           | Passez de la vue bilingue à la traduction seule ou à l’original seul sans retraduire la page. Choisissez parmi 10 styles, changez la police ou activez le mode sombre.                                                                                         |
| [Texte sélectionné](https://eigenlux-ai.github.io/interline-translator/fr/?lang=fr#panel-1)   | Sélectionnez une expression et cliquez sur l’icône de traduction pour lire, copier ou écouter le résultat. Certains moteurs d’IA peuvent aussi expliquer les mots en contexte.                                                                                 |
| [Champs de texte](https://eigenlux-ai.github.io/interline-translator/fr/?lang=fr#panel-2)     | Vérifiez que l’option **Réglages → Général → Traduction dans les champs** est activée. Rédigez un brouillon puis appuyez rapidement **trois fois sur la barre d’espace** pour le remplacer par sa traduction. Vous disposez de quelques secondes pour annuler. |
| [Sous-titres YouTube](https://eigenlux-ai.github.io/interline-translator/fr/?lang=fr#panel-3) | Cliquez sur le bouton **CC** d’Interline dans le lecteur pour traduire les sous-titres de cette lecture. Le bouton des réglages juste à côté permet de modifier l’affichage, la langue et le moteur.                                                           |

Vous pouvez choisir une langue différente pour la rédaction et la lecture. Réglez le raccourci sur 2 à 5 appuis consécutifs sur la barre d’espace. Pour traduire un seul brouillon en anglais, commencez-le par `/en` ou `en:`.

Les pages internes du navigateur comme `chrome://extensions` et `about:addons` bloquent les extensions. Certains sites et éditeurs restreignent également la traduction.

**Captures d’écran** · [Carte de sélection](./assets/store/chrome/fr/screenshot-2-select.jpg) · [Traduction de brouillon](./assets/store/chrome/fr/screenshot-3-reply.jpg)

## Sous-titres YouTube

Interline utilise les sous-titres existants sur les vidéos, les Shorts, les lecteurs intégrés et les directs, y compris avec DVR. Il peut privilégier les sous-titres manuels déjà disponibles dans votre langue. Il ne transcrit pas l’audio. La traduction automatique des sous-titres est désactivée par défaut et indépendante de la traduction de page.

Si la traduction prend du retard sur une vidéo aux sous-titres horodatés, choisissez **Mettre en pause et préparer** pour traduire les répliques suivantes à l’avance. Sélectionnez **Continuer la lecture** lorsque vous êtes prêt. La lecture ne reprend jamais d’elle-même. Pour les sous-titres en direct, essayez un moteur plus rapide.

Ajustez l’apparence et les limites de requêtes ou exportez le diagnostic dans **Réglages → Sous-titres vidéo**. Effacez les traductions de sous-titres dans **Réglages → Cache**.

[Essayer le bouton de sous-titres](https://eigenlux-ai.github.io/interline-translator/fr/?lang=fr#panel-3) · La démo associe des exemples de sous-titres à une scène générée par IA.

## Choisir votre moteur de traduction

Utilisez Google Traduction ou connectez **OpenAI, Anthropic, Google Gemini, OpenRouter** ou tout point de terminaison compatible avec l’API OpenAI ou Anthropic. Un service local comme Ollama fonctionne également avec un point de terminaison compatible. Les fournisseurs peuvent facturer l’utilisation ou imposer des quotas.

Avec un moteur d’IA, vous pouvez définir le ton, modifier les prompts et harmoniser la terminologie grâce à un glossaire. Les règles par site permettent de traduire automatiquement certains sites ou de les ignorer. L’interface prend en charge 12 langues, dont l’arabe de droite à gauche. Vous pouvez la modifier indépendamment de la langue de lecture.

## Traitement de vos données

- Interline ne repose sur aucun compte, ni analyse d’usage, ni télémétrie, ni relais de traduction. Votre navigateur envoie le texte directement au fournisseur choisi, y compris Google pour le moteur intégré. Les requêtes peuvent inclure vos brouillons, les sous-titres et les identifiants nécessaires à l’authentification.
- Les requêtes d’IA peuvent inclure le titre de la page, le texte voisin et les entrées correspondantes du glossaire. Si vous activez **Utiliser le contexte de la page**, le fournisseur reçoit aussi jusqu’aux 8 000 premiers caractères de la page, y compris le texte que vous n’avez pas encore fait défiler.
- Les réglages, les clés API et les traductions en cache sont stockés localement. Les sauvegardes excluent par défaut les clés API, les en-têtes personnalisés et les paramètres de requête des points de terminaison. Un export confirmé séparément les inclut en clair. Gardez vos sauvegardes privées.

[Politique de confidentialité](./PRIVACY.md)

## Compiler depuis les sources

Vous aurez besoin de Git, Node.js 22.12+ et pnpm 10.7.1.

```sh
git clone https://github.com/eigenlux-ai/interline-translator.git
cd interline-translator
pnpm install --frozen-lockfile
```

- **Chrome** — Exécutez `pnpm build`. Ouvrez `chrome://extensions`, activez le mode développeur et chargez `.output/chrome-mv3/` comme extension non empaquetée.
- **Firefox** — Exécutez `pnpm build:firefox`. Ouvrez `about:debugging#/runtime/this-firefox` et chargez `.output/firefox-mv3/manifest.json` comme module complémentaire temporaire.

## Développement

Interline utilise WXT, React, Mantine et TypeScript, sur la base de [aie-wxt-mantine-surface-template](https://github.com/AIE-Templates/aie-wxt-mantine-surface-template).

| WXT                         | Chrome       | Firefox              |
| --------------------------- | ------------ | -------------------- |
| Développement (HMR)         | `pnpm dev`   | `pnpm dev:firefox`   |
| Compiler depuis les sources | `pnpm build` | `pnpm build:firefox` |
| ZIP                         | `pnpm zip`   | `pnpm zip:firefox`   |

```sh
pnpm compile
pnpm lint
pnpm test
```

[Contribuer](./CONTRIBUTING.md) · [Guide du site web](./website/README.md) · [Ressources des boutiques](./assets/store/README.md)

[Signaler un bug](https://github.com/eigenlux-ai/interline-translator/issues/new?template=bug_report.yml) · [Proposer une fonctionnalité](https://github.com/eigenlux-ai/interline-translator/issues/new?template=feature_request.yml) · [Pull requests](https://github.com/eigenlux-ai/interline-translator/pulls)

Indiquez la version de votre navigateur et les étapes pour reproduire le problème. Ne publiez ni clés API, ni contenu de pages privées, ni sauvegardes dans les tickets publics.
