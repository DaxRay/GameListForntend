import type { Game } from '../domain/types';

// Original fictional fixtures; duration is illustrative, not measured playtime.
export const games: Game[] = [
  {
    id: 'a0ce4f2d-719a-4408-8e50-d06bad6a62cf',
    title: 'Orbit Letters',
    genre: 'adventure',
    platforms: ['pc', 'switch'],
    estimatedMinutes: 480,
    coverKey: 'orbit',
    description:
      'Доставляйте письма между орбитальными станциями и собирайте истории их обитателей. Неспешное путешествие о расстояниях, дружбе и том, что остаётся между строк.',
  },
  {
    id: 'b0ce4f2d-719a-4408-8e50-d06bad6a62cf',
    title: 'Moss Garden',
    genre: 'puzzle',
    platforms: ['pc', 'switch'],
    estimatedMinutes: 240,
    coverKey: 'garden',
    description:
      'Верните жизнь саду, который помнит каждого своего посетителя. Меняйте направление воды, открывайте заросшие тропы и решайте небольшие пространственные загадки.',
  },
  {
    id: 'c0ce4f2d-719a-4408-8e50-d06bad6a62cf',
    title: 'Neon District',
    genre: 'action',
    platforms: ['pc', 'playstation', 'xbox'],
    estimatedMinutes: 720,
    coverKey: 'neon',
    description:
      'Ночной город живёт по собственным правилам. Исследуйте крыши, выбирайте маршруты и разбирайтесь в истории исчезнувшего района в динамичном приключении.',
  },
  {
    id: 'd0ce4f2d-719a-4408-8e50-d06bad6a62cf',
    title: 'Aurora Trails',
    genre: 'adventure',
    platforms: ['pc', 'xbox'],
    estimatedMinutes: 180,
    coverKey: 'trails',
    description:
      'Пройдите по северной тропе к старой обсерватории. Составляйте карту звёзд, находите заброшенные стоянки и слушайте истории путешественников.',
  },
  {
    id: 'e0ce4f2d-719a-4408-8e50-d06bad6a62cf',
    title: 'Glass Islands',
    genre: 'puzzle',
    platforms: ['pc', 'playstation'],
    estimatedMinutes: 360,
    coverKey: 'shards',
    description:
      'Острова из цветного стекла меняются под лучами солнца. Соединяйте отражения, создавайте мосты и ищите дорогу к маяку.',
  },
  {
    id: 'f0ce4f2d-719a-4408-8e50-d06bad6a62cf',
    title: 'Harbor Stories',
    genre: 'rpg',
    platforms: ['pc', 'switch'],
    estimatedMinutes: 1500,
    coverKey: 'harbor',
    description:
      'Небольшой порт становится вашим домом. Знакомьтесь с экипажами, выбирайте союзников и помогайте городу пережить сезон штормов.',
  },
  {
    id: '10ce4f2d-719a-4408-8e50-d06bad6a62cf',
    title: 'Lunar Assembly',
    genre: 'strategy',
    platforms: ['pc'],
    estimatedMinutes: 1200,
    coverKey: 'orbit',
    description:
      'Спланируйте первую лунную мастерскую. Управляйте ресурсами, соединяйте производственные линии и заботьтесь о команде на далёкой станции.',
  },
  {
    id: '20ce4f2d-719a-4408-8e50-d06bad6a62cf',
    title: 'Quiet Current',
    genre: 'adventure',
    platforms: ['pc', 'switch'],
    estimatedMinutes: 90,
    coverKey: 'harbor',
    description:
      'Один вечер, лодка и река без спешки. Собирайте небольшие воспоминания, исследуя берега и слушая звуки воды.',
  },
  {
    id: '30ce4f2d-719a-4408-8e50-d06bad6a62cf',
    title: 'Signal Runner',
    genre: 'action',
    platforms: ['pc', 'xbox'],
    estimatedMinutes: 300,
    coverKey: 'neon',
    description:
      'Проведите последний радиосигнал через спящий мегаполис. Короткие маршруты требуют точного расчёта и позволяют пробовать снова.',
  },
  {
    id: '40ce4f2d-719a-4408-8e50-d06bad6a62cf',
    title: 'The Last Greenhouse',
    genre: 'strategy',
    platforms: ['pc', 'playstation'],
    estimatedMinutes: 600,
    coverKey: 'garden',
    description:
      'Постройте теплицу на краю зимнего города. Находите баланс между энергией, водой и разнообразием растений.',
  },
  {
    id: '50ce4f2d-719a-4408-8e50-d06bad6a62cf',
    title: 'Velvet Peaks',
    genre: 'rpg',
    platforms: ['pc', 'playstation', 'xbox'],
    estimatedMinutes: 2100,
    coverKey: 'trails',
    description:
      'Соберите отряд исследователей и отправьтесь за горный перевал. Решения в диалогах меняют отношения спутников и маршрут экспедиции.',
  },
  {
    id: '60ce4f2d-719a-4408-8e50-d06bad6a62cf',
    title: 'Wandering Shapes',
    genre: 'puzzle',
    platforms: ['pc', 'switch'],
    estimatedMinutes: null,
    coverKey: 'shards',
    description:
      'Экспериментальная коллекция головоломок о форме и цвете. Ищите собственные решения без таймера и обязательного порядка уровней.',
  },
];
