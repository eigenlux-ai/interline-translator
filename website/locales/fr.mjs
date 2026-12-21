export default {
  lang: 'fr',
  title: 'Interline — Lire le web en deux langues',
  description:
    'Extension libre pour Chrome et Firefox. Interline place la traduction sous chaque paragraphe et traduit le texte sélectionné ou vos brouillons dans le champ.',
  skip: 'Aller au contenu',
  nav: {
    how: 'Usages',
    engines: 'Moteurs',
    faq: 'Questions',
    language: 'Langue',
    label: 'Navigation principale',
    repo: 'GitHub',
  },
  installChrome: 'Pour Chrome',
  installFirefox: 'Pour Firefox',
  note: 'Libre et gratuit · Sans compte · Chrome 116+ et Firefox 140+ sur ordinateur',
  mobileNote: 'Libre et gratuit · Sans compte\nSur ordinateur · Chrome 116+ / Firefox 140+',
  source: 'Code source',
  hero: {
    eyebrow: 'EXTENSION LIBRE DE TRADUCTION WEB',
    title: 'Lire',
    emphasis: 'en deux langues',
    intro:
      'Avec Alt + T, la traduction apparaît sous chaque paragraphe.\nPour une seule phrase, sélectionnez-la et cliquez sur l’icône de traduction.',
    mobileIntro: 'Alt + T traduit la page.\nPour une phrase, sélectionnez-la et cliquez sur l’icône de traduction.',
    explore: 'Exemples',
    benefits: ['Lecture bilingue', 'Sans clé API', 'Votre propre IA'],
    mobileBenefits: ['Lecture\nbilingue', 'Sans clé\nAPI', 'Votre\npropre IA'],
    sample: {
      name: 'CARNET',
      mode: 'English → Français',
      series: 'SUR LA CRÊTE',
      sourceLang: 'en',
      title: 'Dusk in the valley',
      original: 'At dusk, the wind died down. Only one window in the valley was lit.\nSmoke rose from the chimney.',
      translation:
        'Au crépuscule, le vent est tombé. Une seule fenêtre brillait dans la vallée.\nDe la fumée montait de la cheminée.',
      mobileOriginal:
        'At dusk, the wind died down. Only one window in the valley was lit. Smoke rose from the chimney.',
      mobileTranslation:
        'Au crépuscule, le vent est tombé. Une seule fenêtre brillait dans la vallée. De la fumée montait de la cheminée.',
    },
  },
  experienceLabel: '01 / EXEMPLES',
  experienceTitle: 'Trois façons de traduire',
  experienceIntro: 'Restez sur la page au lieu de copier le texte dans un autre onglet.',
  tabs: [
    {
      label: 'Page',
      title: 'Changer de vue',
      text: 'Affichez les deux langues ensemble, l’original seul ou la traduction seule. Changer de vue ne renvoie pas de requête.',
      key: 'Alt + T',
      hint: 'Activer ou désactiver la traduction de la page',
      alt: 'Interface d’Interline affichant des paragraphes en anglais suivis de leur traduction en français',
    },
    {
      label: 'Sélection',
      title: 'Traduire un mot ou une phrase',
      text: 'Dans la carte qui s’affiche, lisez, copiez ou écoutez la traduction. Certains moteurs d’IA proposent aussi des notes de vocabulaire.',
      key: 'Sélectionnez le texte',
      hint: 'Cliquez sur l’icône de traduction',
      alt: 'Carte de traduction Interline affichée sous une phrase sélectionnée',
    },
    {
      label: 'Saisie',
      title: 'Traduire en cours de rédaction',
      text: 'Activez la traduction dans les champs, puis appuyez trois fois rapidement sur la barre d’espace dans un champ compatible pour remplacer votre brouillon par sa traduction. Vous disposez de quelques secondes pour annuler. Les langues de lecture et de rédaction se règlent séparément.',
      key: 'Espace × 3',
      hint: 'Traduire le brouillon',
      alt: 'Brouillon traduit directement dans le champ de saisie, avec le bouton pour rétablir l’original',
    },
  ],
  screenshotNote: 'Capture de l’extension · Texte d’exemple',
  engineLabel: '02 / MOTEURS DE TRADUCTION',
  engineTitle: 'Google Traduction\nou votre propre IA',
  engineText:
    'Google Traduction est prêt à l’emploi. Un service d’IA permet en plus d’ajuster le vocabulaire et le style.',
  engineBasicLabel: 'GOOGLE TRADUCTION',
  engineBasic: 'Sans clé API',
  engineBasicText: 'Traduisez dès l’installation d’Interline.',
  engineAILabel: 'AVEC VOTRE CLÉ API',
  engineAI: 'Connectez votre service d’IA',
  engineAIText: 'Ajoutez votre clé API pour personnaliser les consignes, les styles de traduction et les glossaires.',
  compatible:
    'Les API compatibles OpenAI ou Anthropic fonctionnent aussi. Avec la configuration adaptée, vous pouvez relier un service local comme Ollama.',
  cost: 'Le moteur intégré dépend de votre connexion et de la disponibilité du service. Les fournisseurs d’IA peuvent facturer l’usage de leur API, et la qualité varie selon le modèle et vos réglages.',
  trustLabel: '03 / LOGICIEL LIBRE ET CONFIDENTIALITÉ',
  trustTitle: 'Que devient votre texte ?',
  trust: [
    [
      'Licence MIT',
      'Le code source est public. Vous pouvez compiler Interline, le modifier et proposer des améliorations.',
    ],
    [
      'Sans inscription',
      'Votre navigateur conserve vos réglages et vos clés API. Interline ne collecte ni statistiques d’utilisation ni données de télémétrie.',
    ],
    [
      'Envoi direct',
      'Votre navigateur envoie le texte directement au service choisi. Avec le moteur intégré, c’est Google qui le reçoit.',
    ],
  ],
  privacy: 'Politique de confidentialité',
  faqLabel: '04 / AVANT L’INSTALLATION',
  faqTitle: 'Questions\nfréquentes',
  faqs: [
    [
      'Interline est-il gratuit ?',
      'Oui. Interline est un logiciel libre et gratuit sous licence MIT. Le moteur Google Traduction intégré ne nécessite aucune clé API. Les services d’IA tiers peuvent facturer les appels à leur API.',
    ],
    [
      'Comment traduire ma première page ?',
      'Installez Interline depuis le Chrome Web Store ou les modules complémentaires Firefox. Ouvrez un article, puis utilisez le bouton flottant, le menu contextuel ou Alt + T. Cliquez sur l’icône d’Interline dans la barre d’outils pour choisir la langue de lecture et le moteur.',
    ],
    [
      'Toutes les pages sont-elles compatibles ?',
      'Interline fonctionne sur ordinateur, à partir de Chrome 116 et Firefox 140. Le navigateur bloque la traduction sur les pages protégées, comme le gestionnaire d’extensions. La mise en page et les éditeurs varient d’un site à l’autre : la compatibilité n’est donc pas garantie partout. N’hésitez pas à signaler les problèmes sur GitHub.',
    ],
    [
      'À qui le texte de la page est-il envoyé ?',
      'Votre navigateur envoie le texte directement au service choisi — Google pour le moteur intégré. Les fonctions d’IA peuvent y joindre le titre de la page, les passages voisins et des entrées du glossaire. Si l’option « Utiliser le contexte de la page » est activée, les 8 000 premiers caractères de la page sont également transmis. Chaque fournisseur applique sa propre politique de données ; consultez la politique de confidentialité pour en savoir plus.',
    ],
    [
      'Puis-je personnaliser l’affichage ?',
      'Oui. Vous disposez de trois vues de lecture, de dix styles de traduction et d’un thème clair ou sombre. Vous pouvez aussi définir des règles de traduction automatique par site, et exporter ou importer vos réglages. Conservez le fichier JSON exporté en lieu sûr : il contient vos clés API.',
    ],
  ],
  closing: 'Essayez-le sur un article',
  closingText: 'Installez Interline, ouvrez un article dans une autre langue et appuyez sur Alt + T.',
  footerTag: 'Extension libre de lecture bilingue',
  footer: ['Code source', 'Signaler un problème', 'Confidentialité'],
  license: 'Licence MIT',
};
