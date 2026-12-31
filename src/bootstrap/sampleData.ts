type About = { description: string; title: string };
type Streamer = { live?: About; past: (About & { daysAgo: number; hours: number })[]; username: string };

export const streamers: Streamer[] = [
  {
    live: {
      description: 'Gramy do pierwszej wygranej. Pytania o build piszcie na czacie.',
      title: 'Rankingi z widzami'
    },
    past: [
      { daysAgo: 3, description: 'Trzecie podejście do ostatniego bossa.', hours: 3, title: 'Ostatni boss' },
      { daysAgo: 24, description: 'Pierwsze wrażenia po aktualizacji.', hours: 2, title: 'Nowy sezon' },
      { daysAgo: 52, description: 'Od menu do pierwszego miasta.', hours: 4, title: 'Zaczynamy nową grę' }
    ],
    username: 'kuba_gra'
  },
  {
    live: { description: 'Szkic, kolor i światło w jednym wieczorze.', title: 'Rysuję smoka od zera' },
    past: [
      { daysAgo: 6, description: 'Ćwiczymy proporcje na prostych bryłach.', hours: 2, title: 'Postać w ruchu' },
      { daysAgo: 35, description: 'Jak dobieram paletę do ilustracji.', hours: 1, title: 'Kolory bez tajemnic' }
    ],
    username: 'ola_rysuje'
  },
  {
    past: [
      {
        daysAgo: 2,
        description: 'Farsz, ciasto i lepienie krok po kroku.',
        hours: 2,
        title: 'Pierogi na trzy sposoby'
      },
      { daysAgo: 40, description: 'Zakwas i pierwszy bochenek.', hours: 3, title: 'Chleb na zakwasie' }
    ],
    username: 'ada_gotuje'
  }
];

export const viewers = ['marek_92', 'zuzia', 'pawel_k', 'natalia', 'bartek_wro', 'iga_nocna'];

export const messages = [
  'Cześć wszystkim!',
  'Hej, dopiero wpadłem. Dużo mnie ominęło?',
  'Obraz i dźwięk w porządku, dzięki za nowy mikrofon',
  'Jak długo dziś nadajesz?',
  'To wyszło świetnie',
  'Możesz pokazać to jeszcze raz?',
  'Zapisuję sobie, spróbuję w weekend',
  'Pozdrowienia z Wrocławia'
];
