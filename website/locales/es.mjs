export default {
  lang: 'es',
  title: 'Interline — La web en dos idiomas',
  description:
    'Extensión de código abierto para Chrome y Firefox. Muestra la traducción bajo cada párrafo y traduce texto seleccionado o borradores en el mismo campo.',
  skip: 'Ir al contenido',
  nav: {
    how: 'Ejemplos',
    engines: 'Motores',
    faq: 'Preguntas',
    language: 'Idioma',
    label: 'Navegación principal',
    repo: 'GitHub',
  },
  installChrome: 'Para Chrome',
  installFirefox: 'Para Firefox',
  note: 'Gratis y de código abierto · Sin cuenta · Chrome 116+ · Firefox 140+ (escritorio)',
  mobileNote: 'Gratis y de código abierto · Sin cuenta\nPara escritorio · Chrome 116+ / Firefox 140+',
  source: 'Ver código',
  hero: {
    eyebrow: 'TRADUCTOR WEB DE CÓDIGO ABIERTO',
    title: 'Leer',
    emphasis: 'en dos idiomas',
    intro:
      'Pulsa Alt + T para ver la traducción bajo cada párrafo.\nSi solo quieres una frase, selecciónala y haz clic en el icono de traducción.',
    mobileIntro: 'Alt + T traduce la página. Para una frase,\nselecciónala y haz clic en el icono de traducción.',
    explore: 'Ver ejemplos',
    benefits: ['Lectura bilingüe', 'Sin clave de API', 'Usa tu propia IA'],
    mobileBenefits: ['Lectura\nbilingüe', 'Sin clave\nde API', 'Tu propia\nIA'],
    sample: {
      name: 'APUNTES',
      mode: 'English → Español',
      series: 'DESDE LA CRESTA',
      sourceLang: 'en',
      title: 'Dusk in the valley',
      original: 'At dusk, the wind died down. Only one window in the valley was lit.\nSmoke rose from the chimney.',
      translation:
        'Al anochecer, el viento amainó. En el valle solo había una ventana iluminada.\nDe la chimenea subía humo.',
      mobileOriginal:
        'At dusk, the wind died down. Only one window in the valley was lit. Smoke rose from the chimney.',
      mobileTranslation:
        'Al anochecer, el viento amainó. En el valle solo había una ventana iluminada. De la chimenea subía humo.',
    },
  },
  experienceLabel: '01 / EJEMPLOS',
  experienceTitle: 'Tres formas de traducir',
  experienceIntro: 'Quédate en la página, sin copiar texto a otra pestaña.',
  tabs: [
    {
      label: 'Página',
      title: 'Cambia de vista',
      text: 'Lee ambos idiomas a la vez o muestra solo el original o solo la traducción. Cambiar de vista no vuelve a enviar ninguna solicitud.',
      key: 'Alt + T',
      hint: 'Activar o desactivar la traducción de la página',
      alt: 'Interfaz real de Interline con cada párrafo original y su traducción debajo',
    },
    {
      label: 'Selección',
      title: 'Traduce una palabra o una frase',
      text: 'En la ventana emergente puedes leer, copiar o escuchar la traducción. Algunos motores de IA también ofrecen notas de vocabulario.',
      key: 'Selecciona el texto',
      hint: 'Haz clic en el icono de traducción',
      alt: 'Ventana emergente de Interline con la traducción del texto seleccionado',
    },
    {
      label: 'Escritura',
      title: 'Traduce tu borrador sin salir del campo',
      text: 'Activa la traducción en campos de texto y pulsa la barra espaciadora tres veces seguidas en un campo compatible para sustituir tu borrador por la traducción. Tienes unos segundos para deshacer el cambio, y puedes elegir un idioma distinto para leer y para escribir.',
      key: 'Espacio × 3',
      hint: 'Traducir el borrador',
      alt: 'Campo de texto en Interline con el borrador traducido y la opción de deshacer',
    },
  ],
  screenshotNote: 'Captura de la extensión · Texto de ejemplo',
  engineLabel: '02 / MOTORES DE TRADUCCIÓN',
  engineTitle: 'Traductor de Google\no tu propia IA',
  engineText:
    'El Traductor de Google viene integrado. Con un servicio de IA puedes definir la terminología y el estilo.',
  engineBasicLabel: 'TRADUCTOR DE GOOGLE',
  engineBasic: 'Sin clave de API',
  engineBasicText: 'Empieza a traducir en cuanto instales Interline.',
  engineAILabel: 'CON TU CLAVE DE API',
  engineAI: 'Conecta tu servicio de IA',
  engineAIText: 'Añade tu clave de API para personalizar las instrucciones, los estilos de traducción y los glosarios.',
  compatible:
    'También admite API compatibles con OpenAI y Anthropic. Con la configuración adecuada, puedes conectar servicios locales como Ollama.',
  cost: 'El motor integrado depende de tu conexión y de la disponibilidad del servicio. Los proveedores de IA pueden cobrar por el uso de la API. La calidad varía según el modelo y los ajustes.',
  trustLabel: '03 / CÓDIGO ABIERTO Y PRIVACIDAD',
  trustTitle: 'Adónde va tu texto',
  trust: [
    [
      'Licencia MIT',
      'El código fuente es público. Puedes compilar Interline, modificarlo y aportar cambios al proyecto.',
    ],
    [
      'Sin cuenta',
      'Tu navegador guarda los ajustes y las claves de API. Interline no recoge estadísticas de uso ni datos de telemetría.',
    ],
    [
      'Envío directo',
      'Tu navegador envía el texto directamente al proveedor que elijas. Con el motor integrado, ese proveedor es Google.',
    ],
  ],
  privacy: 'Cómo se tratan los datos',
  faqLabel: '04 / ANTES DE INSTALAR',
  faqTitle: 'Preguntas\nfrecuentes',
  faqs: [
    [
      '¿Interline es gratis?',
      'Sí. Interline es gratuito y de código abierto bajo licencia MIT. El Traductor de Google integrado no necesita clave de API. Los proveedores externos de IA pueden cobrar por el uso de su API.',
    ],
    [
      '¿Cómo empiezo a traducir?',
      'Instala Interline desde Chrome Web Store o desde el sitio de complementos de Firefox. Abre un artículo y usa el botón flotante, el menú contextual o Alt + T. Haz clic en el icono de Interline en la barra de herramientas para elegir el idioma de lectura y el motor.',
    ],
    [
      '¿Funciona en todas las páginas?',
      'Interline es compatible con Chrome 116 o posterior y Firefox 140 o posterior en escritorio. En páginas restringidas, como el gestor de extensiones, el navegador no permite la traducción en la página. Como cada sitio tiene su propio diseño y editor, no se garantiza la compatibilidad en todas partes. Si encuentras un fallo, puedes avisar en GitHub.',
    ],
    [
      '¿Quién recibe el texto de la página?',
      'Las solicitudes salen directamente de tu navegador hacia el proveedor elegido, incluido Google si usas el motor integrado. Las funciones de IA pueden enviar el título de la página, el texto cercano y entradas del glosario como contexto. Si activas «Usar el contexto de la página», también se envían los primeros 8000 caracteres del texto. Cada proveedor aplica su propia política de datos; consulta la política de privacidad para más detalles.',
    ],
    [
      '¿Puedo cambiar el aspecto de las traducciones?',
      'Sí. Puedes elegir entre tres vistas de lectura, 10 estilos de traducción y un tema claro u oscuro. También puedes configurar reglas de traducción automática por sitio e importar o exportar tus ajustes. El archivo JSON exportado incluye tus claves de API, así que guárdalo en un lugar privado.',
    ],
  ],
  closing: 'Prueba con un artículo',
  closingText: 'Instala Interline, abre un artículo en otro idioma y pulsa Alt + T.',
  footerTag: 'Extensión de código abierto para leer en dos idiomas',
  footer: ['Código fuente', 'Informar de un problema', 'Política de privacidad'],
  license: 'Licencia MIT',
};
