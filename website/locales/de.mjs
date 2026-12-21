export default {
  lang: 'de',
  title: 'Interline – Webseiten in zwei Sprachen lesen',
  description:
    'Quelloffene Erweiterung für Chrome und Firefox. Interline zeigt die Übersetzung unter jedem Absatz und übersetzt markierte Stellen sowie Entwürfe im Textfeld.',
  skip: 'Zum Inhalt',
  nav: {
    how: 'Funktionen',
    engines: 'Dienste',
    faq: 'Fragen',
    language: 'Sprache',
    label: 'Hauptnavigation',
    repo: 'GitHub',
  },
  installChrome: 'Für Chrome',
  installFirefox: 'Für Firefox',
  note: 'Kostenlos und quelloffen · Ohne Konto · Chrome 116+ · Firefox 140+ (Desktop)',
  mobileNote: 'Kostenlos und quelloffen · Ohne Konto\nFür Desktop · Chrome 116+ / Firefox 140+',
  source: 'Quellcode',
  hero: {
    eyebrow: 'QUELLOFFENER WEBÜBERSETZER',
    title: 'Lesen',
    emphasis: 'in zwei Sprachen',
    intro:
      'Mit Alt + T erscheint die Übersetzung unter jedem Absatz.\nFür einzelne Sätze markieren Sie den Text und klicken auf das Übersetzungssymbol.',
    mobileIntro: 'Alt + T übersetzt die Seite.\nFür einzelne Sätze Text markieren und auf das Symbol klicken.',
    explore: 'Beispiele',
    benefits: ['Zweisprachig lesen', 'Ohne API-Schlüssel', 'Eigene KI nutzen'],
    mobileBenefits: ['Zweisprachig\nlesen', 'Ohne API-\nSchlüssel', 'Eigene KI\nnutzen'],
    sample: {
      name: 'NOTIZEN',
      mode: 'English → Deutsch',
      series: 'VOM BERGKAMM',
      sourceLang: 'en',
      title: 'Dusk in the valley',
      original: 'At dusk, the wind died down. Only one window in the valley was lit.\nSmoke rose from the chimney.',
      translation:
        'In der Dämmerung legte sich der Wind. Im Tal leuchtete nur ein Fenster.\nRauch stieg aus dem Schornstein.',
      mobileOriginal:
        'At dusk, the wind died down. Only one window in the valley was lit. Smoke rose from the chimney.',
      mobileTranslation:
        'In der Dämmerung legte sich der Wind. Im Tal leuchtete nur ein Fenster. Rauch stieg aus dem Schornstein.',
    },
  },
  experienceLabel: '01 / BEISPIELE',
  experienceTitle: 'Drei Wege zur Übersetzung',
  experienceIntro: 'Der Text bleibt dort, wo Sie ihn lesen oder schreiben.',
  tabs: [
    {
      label: 'Webseite',
      title: 'Ansicht wechseln',
      text: 'Lesen Sie beide Sprachen zusammen, nur das Original oder nur die Übersetzung. Beim Umschalten wird keine neue Anfrage gesendet.',
      key: 'Alt + T',
      hint: 'Seitenübersetzung ein- oder ausschalten',
      alt: 'Interline-Ansicht mit englischen Absätzen und der deutschen Übersetzung direkt darunter.',
    },
    {
      label: 'Auswahl',
      title: 'Wörter oder Sätze übersetzen',
      text: 'Im Pop-up können Sie die Übersetzung lesen, kopieren oder vorlesen lassen. Manche KI-Dienste liefern auch Anmerkungen zum Wortschatz.',
      key: 'Text markieren',
      hint: 'Übersetzungssymbol anklicken',
      alt: 'Übersetzungskarte von Interline unter einem markierten englischen Satz.',
    },
    {
      label: 'Textfeld',
      title: 'Entwurf im Textfeld übersetzen',
      text: 'Aktivieren Sie die Übersetzung im Eingabefeld und drücken Sie in einem unterstützten Feld dreimal schnell die Leertaste, um Ihren Entwurf zu ersetzen. Einige Sekunden lang können Sie die Änderung rückgängig machen. Die Zielsprachen für Lesen und Schreiben wählen Sie getrennt.',
      key: 'Leertaste × 3',
      hint: 'Entwurf übersetzen',
      alt: 'Ins Englische übersetzter Entwurf im Textfeld mit der Schaltfläche „Original wiederherstellen“.',
    },
  ],
  screenshotNote: 'Ansicht der Erweiterung · Beispieltext',
  engineLabel: '02 / ÜBERSETZUNGSDIENSTE',
  engineTitle: 'Google Übersetzer\noder die eigene KI',
  engineText:
    'Der Google Übersetzer ist sofort einsatzbereit. Mit einem KI-Dienst können Sie Fachbegriffe und Stil vorgeben.',
  engineBasicLabel: 'GOOGLE ÜBERSETZER',
  engineBasic: 'Ohne API-Schlüssel',
  engineBasicText: 'Nach der Installation können Sie direkt übersetzen.',
  engineAILabel: 'EIGENER API-SCHLÜSSEL',
  engineAI: 'KI-Dienst verbinden',
  engineAIText: 'Hinterlegen Sie Ihren API-Schlüssel, um Anweisungen, Übersetzungsstile und Glossare anzupassen.',
  compatible:
    'OpenAI- und Anthropic-kompatible Schnittstellen funktionieren ebenfalls. Mit passender Einrichtung lassen sich auch lokale Dienste wie Ollama anbinden.',
  cost: 'Der integrierte Dienst hängt von Ihrer Verbindung und der Verfügbarkeit des Anbieters ab. Bei KI-Diensten können API-Gebühren anfallen; die Qualität richtet sich nach Modell und Einstellungen.',
  trustLabel: '03 / QUELLCODE UND DATENSCHUTZ',
  trustTitle: 'Was mit Ihrem Text passiert',
  trust: [
    [
      'MIT-Lizenz',
      'Der Quellcode ist öffentlich. Sie können Interline selbst bauen, anpassen und Änderungen beitragen.',
    ],
    [
      'Ohne Anmeldung',
      'Einstellungen und API-Schlüssel bleiben in Ihrem Browser gespeichert. Interline erfasst weder Nutzungsstatistiken noch Telemetrie.',
    ],
    [
      'Direkt zum Anbieter',
      'Ihr Browser sendet den Text direkt an den gewählten Anbieter. Beim integrierten Dienst ist das Google.',
    ],
  ],
  privacy: 'Datenschutzhinweise',
  faqLabel: '04 / VOR DER INSTALLATION',
  faqTitle: 'Häufige\nFragen',
  faqs: [
    [
      'Ist Interline kostenlos?',
      'Ja. Interline ist kostenlos und quelloffen unter der MIT-Lizenz. Für den integrierten Google Übersetzer brauchen Sie keinen API-Schlüssel. KI-Anbieter können die API-Nutzung in Rechnung stellen.',
    ],
    [
      'Wie übersetze ich die erste Seite?',
      'Installieren Sie Interline aus dem Chrome Web Store oder über Firefox Add-ons. Öffnen Sie einen Artikel und nutzen Sie die schwebende Schaltfläche, das Kontextmenü oder Alt + T. Über das Interline-Symbol in der Symbolleiste wählen Sie Lesesprache und Dienst.',
    ],
    [
      'Funktioniert Interline auf jeder Webseite?',
      'Interline unterstützt Chrome ab Version 116 und Firefox ab Version 140 auf dem Desktop. Geschützte Seiten wie die Erweiterungsverwaltung lassen sich nicht übersetzen. Da Seitenaufbau und Texteditoren je nach Website variieren, ist eine reibungslose Funktion nicht überall garantiert. Melden Sie Probleme gern auf GitHub.',
    ],
    [
      'Wer erhält den Text der Seite?',
      'Ihr Browser sendet ihn direkt an den gewählten Dienst – beim integrierten Dienst an Google. KI-Funktionen können den Seitentitel, benachbarte Textstellen und Glossareinträge als Kontext mitsenden. Ist „Seitenkontext berücksichtigen“ aktiv, werden zusätzlich die ersten 8.000 Zeichen der Seite übermittelt. Für jeden Anbieter gelten eigene Datenschutzregeln; mehr dazu in den Datenschutzhinweisen.',
    ],
    [
      'Lässt sich die Darstellung anpassen?',
      'Ja. Zur Wahl stehen drei Leseansichten, zehn Übersetzungsstile sowie ein helles oder dunkles Design. Außerdem können Sie die automatische Übersetzung pro Website regeln und Einstellungen exportieren oder importieren. Die exportierte JSON-Datei enthält Ihre API-Schlüssel – bewahren Sie sie sicher auf.',
    ],
  ],
  closing: 'Testen Sie es an einem Artikel',
  closingText: 'Installieren Sie Interline, öffnen Sie einen fremdsprachigen Artikel und drücken Sie Alt + T.',
  footerTag: 'Quelloffene Erweiterung zum zweisprachigen Lesen',
  footer: ['Quellcode', 'Problem melden', 'Datenschutz'],
  license: 'MIT-Lizenz',
};
