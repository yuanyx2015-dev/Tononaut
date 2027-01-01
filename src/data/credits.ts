type Section = { heading: string; detail: string; links: [string, string][] };
const cc0: [string, string] = [
  'CC0 1.0 · Public domain dedication',
  'https://creativecommons.org/publicdomain/zero/1.0/',
];
export const credits = {
  chopin: [
    {
      heading: 'Composition',
      detail:
        'Frédéric Chopin · Nocturne in C minor, Op. 48, No. 1. Public domain. Breitkopf & Härtel, Leipzig, 1842, plate 6653. Copy PL-Wbfc 4379/n.',
      links: [
        [
          'Edition record · RISM',
          'https://opac.rism.info/search?id=1001009036&View=rism',
        ],
      ],
    },
    {
      heading: 'Sheet music · Digital transcription',
      detail:
        "First Editions of Fryderyk Chopin's Music\n© 2017–2021 The Fryderyk Chopin Institute\n\nEncoded by Tomasz Sierawski. Revisions by Emilia Ziętek and Jędrzej Mróz. Aftertone re-engraved the transcription in Verovio 6.5 as a scrolling system, omitted the tempo and time signature, added measure labels and aligned the score to the recording.",
      links: [
        ['The Fryderyk Chopin Institute · nifc.pl', 'https://nifc.pl'],
        ['Project · chopinscores.org', 'https://chopinscores.org'],
        [
          'Digital scores · GitHub',
          'https://github.com/pl-wnifc/humdrum-chopin-first-editions',
        ],
        [
          'Source transcription · 048-1-BH-001.krn',
          'https://github.com/pl-wnifc/humdrum-chopin-first-editions/blob/main/kern/048-1-BH-001.krn',
        ],
        [
          'CC BY 4.0 · Attribution required',
          'https://creativecommons.org/licenses/by/4.0/',
        ],
      ],
    },
    {
      heading: 'Piano recording',
      detail:
        'Luke Faulkner · Musopen, recording 9285. Wikimedia Commons lists this performance under CC0. Aftertone trimmed the silence, converted the audio to MP3 and synchronized the score and animation to the performance.',
      links: [
        [
          'Recording source · Wikimedia Commons',
          'https://commons.wikimedia.org/wiki/File:Chopin_Nocturne_in_C_minor_Op._48_no._1_Luke_Faulkner.ogg',
        ],
        cc0,
      ],
    },
  ],
  debussy: [
    {
      heading: 'Composition',
      detail:
        'Claude Debussy (1862–1918) · Première Arabesque in E major, Deux Arabesques, L. 66, No. 1. Public domain. Source edition credited by Mutopia to Durand et Fils, 1904.',
      links: [
        [
          'Edition record · The Mutopia Project',
          'https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1777',
        ],
      ],
    },
    {
      heading: 'Sheet music · Digital transcription',
      detail:
        'Keith OHara · The Mutopia Project, Mutopia-2011/10/25-1777. Typeset in GNU LilyPond 2.12.3 and dedicated to the public domain by the typesetter. Aftertone cropped the five A4 pages into a continuous strip, added measure numbers and estimated cursor positions within each bar.',
      links: [
        [
          'A4 score',
          'https://www.mutopiaproject.org/ftp/DebussyC/L66/debussy_Arabesque_1/debussy_Arabesque_1-a4.pdf',
        ],
        [
          'LilyPond source',
          'https://www.mutopiaproject.org/ftp/DebussyC/L66/debussy_Arabesque_1/debussy_Arabesque_1.ly',
        ],
        [
          'Public domain dedication · as cited in the score',
          'https://creativecommons.org/licenses/publicdomain/',
        ],
      ],
    },
    {
      heading: 'Live piano · Patrizia Prati',
      detail:
        'Claude Debussy · Première Arabesque. Patrizia Prati, piano. Recorded live at the Museo del Romanticismo, Madrid, 17 May 2016. Provided by Patrizia Prati through Wikimedia España. Recording licensed under Creative Commons Attribution-ShareAlike 4.0 International. Aftertone converted the supplied Ogg to MP3 and synchronized the scrolling score and moving colour field to the performance. The synchronized audiovisual adaptation is also licensed under CC BY-SA 4.0. No endorsement is implied.',
      links: [
        [
          'Original recording and permissions · Wikimedia Commons',
          'https://commons.wikimedia.org/wiki/File:Claude_Debussy_-_Premi%C3%A8re_Arabesque_-_Patrizia_Prati.ogg',
        ],
        [
          'CC BY-SA 4.0 · Recording and synchronized adaptation',
          'https://creativecommons.org/licenses/by-sa/4.0/',
        ],
        [
          'Licence terms and disclaimer',
          'https://creativecommons.org/licenses/by-sa/4.0/legalcode.en',
        ],
        [
          'Timing reference · Public-domain Mutopia MIDI',
          'https://www.mutopiaproject.org/ftp/DebussyC/L66/debussy_Arabesque_1/debussy_Arabesque_1.mid',
        ],
      ],
    },
  ],
  bach: [
    {
      heading: 'Composition',
      detail:
        'Johann Sebastian Bach · Invention No. 1 in C major, BWV 772. Public domain.',
      links: [],
    },
    {
      heading: 'Sheet music · Historical edition',
      detail:
        'Carl Ferdinand Becker, ed. Bach-Gesellschaft III, Breitkopf & Härtel, Leipzig, 1853, printed page 1. Public-domain edition. Aftertone transcribed the scan, re-engraved the score in Verovio 6.5 and added timing and measure labels.',
      links: [
        [
          'Scan · University of Łódź',
          'https://bcul.lib.uni.lodz.pl/dlibra/publication/1031/edition/797',
        ],
      ],
    },
    {
      heading: 'Sampled piano · Archived study',
      detail:
        'Aftertone programmed the performance using Kawai grand piano samples from the Versilian Community Sample Library by Versilian Studios LLC. CC0 applies to the source samples. Aftertone selected timing, dynamics and ornaments, mixed the samples and encoded an MP3.',
      links: [
        ['Source samples · VCSL', 'https://github.com/sgossner/VCSL'],
        cc0,
      ],
    },
  ],
} satisfies Record<string, Section[]>;
