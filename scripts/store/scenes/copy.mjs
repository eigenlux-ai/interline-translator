/**
 * Text of the fictional pages, and the reviewed translations the local adapter returns.
 * English readers see a French page; everyone else sees the English one.
 */
const pages = {
  en: {
    article: { site: 'Shoreline', nav: ['Travel', 'Nature', 'Stories', 'Photos'] },
    guide: {
      site: 'Bread Notes',
      nav: ['Basics', 'Sourdough', 'Kneading', 'Baking', 'Questions'],
      title: 'Understanding sourdough',
      before: 'A sourdough starter is a mix of flour and water where wild yeast lives.',
      after: 'How long it takes depends mostly on the temperature of the room. In winter, allow one more hour.',
    },
    social: {
      app: 'Commons',
      who: 'Camille Laurent',
      handle: '@camille.l',
      ago: '2h',
      post: 'First morning at the lake. The jetty is finally finished, and it only took three weekends!',
      replies: ['24', '8', '312'],
      send: 'Reply',
    },
    video: { title: 'A cabin by the lake', next: ['The forest in winter', 'Building a jetty', 'The village above'] },
  },
  fr: {
    article: { site: 'Rives', nav: ['Voyages', 'Nature', 'Récits', 'Photos'] },
    guide: {
      site: 'Atelier Pain',
      nav: ['Bases', 'Levain', 'Pétrissage', 'Cuisson', 'Questions'],
      title: 'Comprendre le levain',
      before: 'Un levain est un mélange de farine et d’eau où vivent des levures sauvages.',
      after: 'Le temps dépend surtout de la température de la pièce. En hiver, comptez une heure de plus.',
    },
    social: {
      app: 'Parvis',
      who: 'Camille Laurent',
      handle: '@camille.l',
      ago: '2 h',
      post: 'Premier matin au lac. Le ponton est enfin terminé, après trois semaines de travaux !',
      replies: ['24', '8', '312'],
      send: 'Répondre',
    },
    video: {
      title: 'Une cabane au bord du lac',
      next: ['La forêt en hiver', 'Construire un ponton', 'Le village d’en haut'],
    },
  },
};

const english = {
  title: 'The lake before dawn',
  first: 'At five in the morning, mist still covers the water. The fishermen walk down to the shore in silence.',
  second: 'Here, nobody talks about the weather. You look at the colour of the mountain, and you know.',
  third: 'Then the first boat leaves the jetty.',
  phrase: 'Let the dough rest until it doubles in size.',
  reply: 'It looks wonderful! What wood did you use for the deck?',
  cue: 'In the morning I read here, waiting for the light.',
};
const french = {
  title: 'Le lac avant l’aube',
  first: 'À cinq heures du matin, la brume couvre encore l’eau. Les pêcheurs descendent en silence vers la rive.',
  second: 'Ici, on ne parle pas du temps qu’il fait. On regarde la couleur de la montagne, et on sait.',
  third: 'Puis la première barque quitte le ponton.',
  phrase: 'Laissez la pâte reposer jusqu’à ce qu’elle double de volume.',
  reply: 'C’est magnifique ! Quel bois avez-vous utilisé pour le ponton ?',
  cue: 'Le matin, je lis ici en attendant la lumière.',
};

function scene(lang, target, words, [source, original] = ['en', english]) {
  const pair = (key) => [original[key], words[key]];
  const page = pages[source];
  return {
    lang,
    target,
    source,
    article: { ...page.article, title: pair('title'), paragraphs: ['first', 'second', 'third'].map(pair) },
    guide: { ...page.guide, phrase: pair('phrase') },
    social: { ...page.social, target: source, draft: [words.reply, original.reply] },
    video: { ...page.video, cue: pair('cue') },
  };
}

export const scenes = {
  global: scene('en', 'en', english, ['fr', french]),
  zh_CN: scene('zh', 'zh-CN', {
    title: '破晓前的湖',
    first: '清晨五点，湖面还笼着薄雾。渔民们默默走向岸边。',
    second: '这里没有人谈论天气。看一眼山的颜色，心里就有数了。',
    third: '接着，第一条船离开了栈桥。',
    phrase: '让面团静置，直到体积膨胀到原来的两倍。',
    reply: '太好看了！平台用的是什么木头？',
    cue: '早晨我在这里看书，等天亮起来。',
  }),
  zh_TW: scene('zh-TW', 'zh-TW', {
    title: '破曉前的湖',
    first: '清晨五點，湖面仍籠罩著薄霧。漁民們默默走向岸邊。',
    second: '這裡沒有人談論天氣。看一眼山的顏色，心裡就有數了。',
    third: '接著，第一艘船離開了棧橋。',
    phrase: '讓麵團靜置，直到體積膨脹為原來的兩倍。',
    reply: '太漂亮了！平台用的是什麼木頭？',
    cue: '早晨我在這裡看書，等天亮起來。',
  }),
  ja: scene('ja', 'ja', {
    title: '夜明け前の湖',
    first: '朝五時、湖面はまだ霧に包まれている。漁師たちは黙って岸辺へ下りていく。',
    second: 'ここでは誰も天気の話をしない。山の色を見れば、わかるからだ。',
    third: 'やがて、最初の舟が桟橋を離れる。',
    phrase: '生地が二倍の大きさになるまで休ませます。',
    reply: 'すてきですね！デッキにはどんな木材を使いましたか？',
    cue: '朝はここで本を読み、光を待ちます。',
  }),
  ko: scene('ko', 'ko', {
    title: '동트기 전의 호수',
    first: '새벽 다섯 시, 물 위에는 아직 안개가 덮여 있다. 어부들은 말없이 물가로 내려간다.',
    second: '여기서는 아무도 날씨 이야기를 하지 않는다. 산의 빛깔을 보면 알 수 있으니까.',
    third: '그리고 첫 배가 선착장을 떠난다.',
    phrase: '반죽이 두 배로 부풀 때까지 그대로 두세요.',
    reply: '정말 멋져요! 데크에는 어떤 나무를 쓰셨나요?',
    cue: '아침이면 여기서 책을 읽으며 날이 밝기를 기다려요.',
  }),
  fr: scene('fr', 'fr', french),
  de: scene('de', 'de', {
    title: 'Der See vor Sonnenaufgang',
    first: 'Um fünf Uhr morgens liegt noch Nebel auf dem Wasser. Die Fischer gehen schweigend zum Ufer hinunter.',
    second: 'Hier spricht niemand über das Wetter. Man sieht die Farbe des Berges und weiß Bescheid.',
    third: 'Dann verlässt das erste Boot den Steg.',
    phrase: 'Lassen Sie den Teig ruhen, bis er sich verdoppelt hat.',
    reply: 'Das sieht wunderbar aus! Welches Holz habt ihr für den Steg genommen?',
    cue: 'Morgens lese ich hier und warte auf das Licht.',
  }),
  es: scene('es', 'es', {
    title: 'El lago antes del alba',
    first: 'A las cinco de la mañana, la niebla aún cubre el agua. Los pescadores bajan en silencio hacia la orilla.',
    second: 'Aquí nadie habla del tiempo. Miras el color de la montaña y ya lo sabes.',
    third: 'Entonces la primera barca deja el muelle.',
    phrase: 'Deja reposar la masa hasta que doble su tamaño.',
    reply: '¡Ha quedado precioso! ¿Qué madera usaste para el muelle?',
    cue: 'Por la mañana leo aquí, esperando la luz.',
  }),
  ru: scene('ru', 'ru', {
    title: 'Озеро перед рассветом',
    first: 'В пять утра над водой ещё стоит туман. Рыбаки молча спускаются к берегу.',
    second: 'Здесь никто не говорит о погоде. Посмотришь на цвет горы — и всё понятно.',
    third: 'И вот первая лодка отходит от причала.',
    phrase: 'Оставьте тесто, пока оно не увеличится вдвое.',
    reply: 'Выглядит чудесно! Какое дерево вы взяли для настила?',
    cue: 'По утрам я читаю здесь и жду рассвета.',
  }),
  pt: scene('pt', 'pt', {
    title: 'O lago antes do amanhecer',
    first: 'Às cinco da manhã, a névoa ainda cobre a água. Os pescadores descem em silêncio até a margem.',
    second: 'Aqui ninguém fala do tempo. Você olha a cor da montanha e já sabe.',
    third: 'Então o primeiro barco deixa o píer.',
    phrase: 'Deixe a massa descansar até dobrar de tamanho.',
    reply: 'Ficou lindo! Que madeira você usou no deque?',
    cue: 'De manhã eu leio aqui, esperando a luz.',
  }),
  it: scene('it', 'it', {
    title: 'Il lago prima dell’alba',
    first: 'Alle cinque del mattino la nebbia copre ancora l’acqua. I pescatori scendono in silenzio verso la riva.',
    second: 'Qui nessuno parla del tempo. Guardi il colore della montagna e lo sai.',
    third: 'Poi la prima barca lascia il pontile.',
    phrase: 'Lascia riposare l’impasto finché non raddoppia.',
    reply: 'È bellissimo! Che legno hai usato per il pontile?',
    cue: 'La mattina leggo qui, aspettando la luce.',
  }),
  ar: scene('ar', 'ar', {
    title: 'البحيرة قبل الفجر',
    first: 'في الخامسة صباحًا، ما زال الضباب يغطي الماء. ينزل الصيادون بصمت نحو الشاطئ.',
    second: 'هنا لا يتحدث أحد عن الطقس. تنظر إلى لون الجبل فتعرف.',
    third: 'ثم يغادر القارب الأول الرصيف.',
    phrase: 'اترك العجين يرتاح حتى يتضاعف حجمه.',
    reply: 'يبدو رائعًا! أي خشب استخدمت؟',
    cue: 'في الصباح أقرأ هنا وأنا أنتظر الضوء.',
  }),
};
