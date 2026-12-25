import fs from 'node:fs';
import path from 'node:path';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { loadDb, resolveStoragePath, saveDb } from './db.ts';

interface StarterBookSpec {
  slug: string;
  title: string;
  author: string;
  englishTitle: string;
  englishAuthor: string;
  year: string;
  description: string;
  coverAssetFilename: string;
  published: 0 | 1;
  isFeatured: 0 | 1;
  createdAt: string;
  pages: Array<{
    heading: string;
    subtitle?: string;
    body: string[];
  }>;
}

const STARTER_BOOKS: StarterBookSpec[] = [
  {
    slug: 'gitanjali',
    title: 'গীতাঞ্জলি',
    author: 'রবীন্দ্রনাথ ঠাকুর',
    englishTitle: 'Gitanjali (Song Offerings)',
    englishAuthor: 'Rabindranath Tagore',
    year: '1910',
    description:
      'রবীন্দ্রনাথ ঠাকুরের নোবেল পুরস্কারপ্রাপ্ত কালজয়ী কাব্যগ্রন্থ। ভক্তি, প্রকৃতি ও মানবতাবাদের অসাধারণ সুর ও বাণীতে সমৃদ্ধ।',
    coverAssetFilename: 'cover_gitanjali_1798182831577.jpg',
    published: 1,
    isFeatured: 1,
    createdAt: '2026-12-20T09:00:00.000Z',
    pages: [
      {
        heading: 'Song I',
        subtitle: 'Endless Life',
        body: [
          'Thou hast made me endless, such is thy pleasure.',
          'This frail vessel thou emptiest again and again,',
          'and fillest it ever with fresh life.',
          '',
          'This little flute of a reed thou hast carried',
          'over hills and dales, and hast breathed through it',
          'melodies eternally new.',
          '',
          'At the immortal touch of thy hands my little heart',
          'loses its limits in joy and gives birth to',
          'utterance ineffable.',
        ],
      },
      {
        heading: 'Song II',
        subtitle: 'The Command to Sing',
        body: [
          'When thou commandest me to sing it seems that my',
          'heart would break with pride; and I look to thy face,',
          'and tears come to my eyes.',
          '',
          'All that is harsh and dissonant in my life melts',
          'into one sweet harmony—and my adoration spreads',
          'wings like a glad bird on its flight across the sea.',
        ],
      },
      {
        heading: 'Song XXXV',
        subtitle: 'Where the Mind Is Without Fear',
        body: [
          'Where the mind is without fear and the head is held high;',
          'Where knowledge is free;',
          'Where the world has not been broken up into fragments',
          'by narrow domestic walls;',
          '',
          'Where words come out from the depth of truth;',
          'Where tireless striving stretches its arms towards perfection;',
          'Where the clear stream of reason has not lost its way',
          'into the dreary desert sand of dead habit;',
          '',
          'Into that heaven of freedom, my Father, let my country awake.',
        ],
      },
      {
        heading: 'Song XXXVI',
        subtitle: 'The Prayer for Strength',
        body: [
          'This is my prayer to thee, my lord—strike,',
          'strike at the root of penury in my heart.',
          '',
          'Give me the strength lightly to bear my joys and sorrows.',
          'Give me the strength to make my love fruitful in service.',
          'Give me the strength never to disown the poor or bend',
          'my knees before insolent might.',
          '',
          'Give me the strength to raise my mind high above daily trifles.',
          'And give me the strength to surrender my strength',
          'to thy will with love.',
        ],
      },
      {
        heading: 'Song LXVII',
        subtitle: 'Light of Dawn',
        body: [
          'Thou art the sky and thou art the nest as well.',
          'O thou beautiful, there in the nest it is thy love',
          'that encloses the soul with colours and sounds and odours.',
          '',
          'There comes the morning with the golden basket',
          'in her right hand bearing the wreath of beauty,',
          'silently to crown the earth.',
        ],
      },
      {
        heading: 'About This Edition',
        subtitle: 'MobileBoi Public Domain Archive',
        body: [
          'Original Bengali title: Gitanjali (1910).',
          'Author: Rabindranath Tagore (1861 - 1941).',
          'Nobel Prize in Literature: 1913.',
          '',
          'This digital reading copy is prepared for the MobileBoi',
          'free library collection so readers can explore the',
          'interactive 3D flipbook experience and download a',
          'clean PDF edition at no cost.',
          '',
          'Admins can replace this PDF file at any time from',
          'the MobileBoi Admin Panel with an original Bengali',
          'scanned or typeset PDF edition.',
        ],
      },
    ],
  },
  {
    slug: 'pather-panchali',
    title: 'পথের পাঁচালী',
    author: 'বিভূতিভূষণ বন্দ্যোপাধ্যায়',
    englishTitle: 'Pather Panchali (Song of the Road)',
    englishAuthor: 'Bibhutibhushan Bandyopadhyay',
    year: '1929',
    description:
      'গ্রামবাংলার নিসর্গ, শৈশবের বিস্ময় ও অপু-দুর্গার অবিস্মরণীয় জীবনগাথা নিয়ে রচিত বাংলা সাহিত্যের অনন্য উপন্যাস।',
    coverAssetFilename: 'cover_pather_panchali_1798182829039.jpg',
    published: 1,
    isFeatured: 0,
    createdAt: '2026-12-18T09:00:00.000Z',
    pages: [
      {
        heading: 'Chapter I: Nishchindipur',
        subtitle: 'A Quiet Village in Bengal',
        body: [
          'Along the narrow shaded lane bordered by bamboo groves',
          'and flowering wild creepers stood the modest house of',
          'Harihar Roy in the village of Nishchindipur.',
          '',
          'Sunlight filtered softly through ancient mango trees,',
          'painting restless patterns on the swept clay courtyard.',
          'Every dawn carried the scent of wet earth, woodsmoke,',
          'and the distant murmur of the Ichhamati river.',
        ],
      },
      {
        heading: 'Chapter II: Apu and Durga',
        subtitle: 'Eyes Full of Wonder',
        body: [
          'To young Apu, the world ended only where the tall',
          'kash flowers swayed against the autumn sky. With his',
          'sister Durga leading the way, every thicket became a',
          'hidden kingdom and every rain shower a celebration.',
          '',
          'They collected fallen berries, listened to old folk',
          'tales from Indir Thakrun, and wondered what lay beyond',
          'the steel rails that cut through the golden fields.',
        ],
      },
      {
        heading: 'Chapter III: The Distant Whistle',
        subtitle: 'Beyond the Horizon',
        body: [
          'Across the sea of white autumn grass, a thin line of',
          'coal smoke curled upward toward the afternoon clouds.',
          'The train rushed past in thunder and steel, leaving',
          'silence that felt wider and deeper than before.',
          '',
          'In Apu’s heart a quiet longing took root—to walk the',
          'long road beyond Nishchindipur and witness the vast',
          'world waiting behind the horizon.',
        ],
      },
      {
        heading: 'Reading Notes',
        subtitle: 'Literary Heritage',
        body: [
          'First serialized: 1928. Published as a book: 1929.',
          'Author: Bibhutibhushan Bandyopadhyay (1894 - 1950).',
          '',
          'Pather Panchali remains one of the most cherished',
          'works of Bengali fiction, celebrating rural dignity,',
          'human tenderness, and the timeless wonder of childhood.',
          '',
          'Full Bengali PDF editions may be uploaded directly',
          'through the MobileBoi Admin Dashboard.',
        ],
      },
    ],
  },
  {
    slug: 'shesher-kobita',
    title: 'শেষের কবিতা',
    author: 'রবীন্দ্রনাথ ঠাকুর',
    englishTitle: 'Shesher Kobita (The Last Poem)',
    englishAuthor: 'Rabindranath Tagore',
    year: '1929',
    description:
      'শিলং-এর কুয়াশাঘেরা পাহাড়ে অমিত ও লাবণ্যের প্রেম, দর্শন এবং কাব্যিক সংলাপের অনবদ্য উপন্যাস।',
    coverAssetFilename: 'cover_shesher_kobita_1798182832705.jpg',
    published: 1,
    isFeatured: 0,
    createdAt: '2026-12-16T09:00:00.000Z',
    pages: [
      {
        heading: 'Part I: The Hills of Shillong',
        subtitle: 'Where Mist Meets Pine',
        body: [
          'High in the pine-scented slopes of Shillong, clouds',
          'drifted effortlessly between garden verandas and steep',
          'winding roads. It was here that Amit Ray, witty and',
          'restless, met Labanya in an unexpected turn of the road.',
          '',
          'Their conversation moved effortlessly from literature',
          'to silence, from playful irony to quiet devotion.',
        ],
      },
      {
        heading: 'Part II: Love and Poetry',
        subtitle: 'Two Distinct Voices',
        body: [
          'Amit spoke in dazzling metaphor, eager to reshape the',
          'world into bright verse. Labanya listened with serene',
          'depth, valuing the unspoken truth beneath every line.',
          '',
          'Between them grew an affection that defied convention—',
          'vivid as mountain sunlight, delicate as evening fog.',
        ],
      },
      {
        heading: 'Part III: The Last Poem',
        subtitle: 'Memory Without Claim',
        body: [
          'Some loves remain purest not in daily possession, but',
          'in the radiant permanence of poetry and memory.',
          'At the parting of their paths, Labanya’s farewell poem',
          'echoed like a quiet lamp lit forever against the dusk.',
        ],
      },
      {
        heading: 'Edition Details',
        subtitle: 'MobileBoi Free Digital Library',
        body: [
          'Original Bengali title: Shesher Kobita (1929).',
          'Author: Rabindranath Tagore (1861 - 1941).',
          '',
          'Use the reader controls below to flip pages, zoom in,',
          'toggle page-turn audio, or download this PDF copy.',
        ],
      },
    ],
  },
  {
    slug: 'agnibeena',
    title: 'অগ্নিবীণা',
    author: 'কাজী নজরুল ইসলাম',
    englishTitle: 'Agnibeena (The Fiery Lute)',
    englishAuthor: 'Kazi Nazrul Islam',
    year: '1922',
    description:
      'বিদ্রোহ, সাম্য ও নবজাগরণের অগ্নিমন্ত্রে রচিত কাজী নজরুল ইসলামের প্রথম ও সর্বাধিক পরিচিত কাব্যগ্রন্থ।',
    coverAssetFilename: 'cover_agnibeena_1798182831407.jpg',
    published: 1,
    isFeatured: 0,
    createdAt: '2026-12-14T09:00:00.000Z',
    pages: [
      {
        heading: 'Invocation: Pralayollas',
        subtitle: 'The Storm That Renews',
        body: [
          'Raise the banner of awakening across the darkening sky.',
          'Out of the storm comes fresh dawn; out of fierce thunder',
          'is born a clearer song for the weary and the oppressed.',
          '',
          'Published in October 1922, Agnibeena ignited a new',
          'rhythm in Bengali poetry—fearless, musical, and alive',
          'with the pulse of freedom.',
        ],
      },
      {
        heading: 'Bidrohi (The Rebel)',
        subtitle: 'Voice of Defiance',
        body: [
          'Say, Valiant One—my head is held ever high!',
          'Before my rising spirit even the highest peaks bow low.',
          '',
          'I am the storm, I am the song of the morning flute.',
          'I rise wherever injustice dares silence the human heart,',
          'and rest only when the oppressed walk free without fear.',
        ],
      },
      {
        heading: 'Kandari Hushiyar',
        subtitle: 'Call to the Helmsman',
        body: [
          'Night deepens across the restless river waters.',
          'Helmsman, steady your hand upon the rudder and watch',
          'the horizon—every passenger across this dark crossing',
          'entrusts their hope to your courage and truth.',
        ],
      },
      {
        heading: 'Edition Details',
        subtitle: 'MobileBoi Archive',
        body: [
          'First published: October 1922.',
          'Poet: Kazi Nazrul Islam (1899 - 1976).',
          '',
          'This free PDF preview is optimized for mobile and',
          'desktop 3D flipbook reading on MobileBoi.',
        ],
      },
    ],
  },
  {
    slug: 'aranyak',
    title: 'আরণ্যক',
    author: 'বিভূতিভূষণ বন্দ্যোপাধ্যায়',
    englishTitle: 'Aranyak (Of the Forest)',
    englishAuthor: 'Bibhutibhushan Bandyopadhyay',
    year: '1939',
    description:
      'অরণ্যের নিস্তব্ধতা, প্রকৃতির রূপ-রস ও মানুষের অস্তিত্বের গভীর উপলব্ধিময় এক অনন্য সাহিত্যকীর্তি।',
    coverAssetFilename: 'cover_aranyak_1798182832594.jpg',
    published: 1,
    isFeatured: 1,
    createdAt: '2026-12-12T09:00:00.000Z',
    pages: [
      {
        heading: 'Entry I: Into the Wild Plains',
        subtitle: 'Lobtulia and Ajmabad',
        body: [
          'When Satyacharan first arrived to manage the vast',
          'forested estate of Lobtulia, the endless stretches of',
          'wild grass, thorny acacia, and silent moonlit groves',
          'felt lonely beyond measure.',
          '',
          'Slowly, however, the forest began to reveal its quiet',
          'language—in the whistle of wind over tall reeds and the',
          'silver hush of winter nights.',
        ],
      },
      {
        heading: 'Entry II: Voices of the Forest',
        subtitle: 'Dhaturia and Jugalprasad',
        body: [
          'Among the clearings lived people of rare grace and',
          'endurance—storytellers, wanderers, and quiet caretakers',
          'who knew every wild blossom by name and loved the land',
          'far more deeply than wealth could measure.',
        ],
      },
      {
        heading: 'Entry III: Farewell to the Woods',
        subtitle: 'An Elegy for Nature',
        body: [
          'As surveyors cleared the thickets to parcel out fields,',
          'Satyacharan carried away an enduring ache—a prayer',
          'that future generations might still remember the quiet',
          'sanctuary of wild green earth.',
        ],
      },
      {
        heading: 'Edition Details',
        subtitle: 'MobileBoi Free Digital Library',
        body: [
          'Original Bengali title: Aranyak (1939).',
          'Author: Bibhutibhushan Bandyopadhyay (1894 - 1950).',
          '',
          'Curated as a featured title in the MobileBoi collection.',
        ],
      },
    ],
  },
  {
    slug: 'padma-nodir-majhi',
    title: 'পদ্মা নদীর মাঝি',
    author: 'মানিক বন্দ্যোপাধ্যায়',
    englishTitle: 'Padma Nadir Majhi (Boatman of the Padma)',
    englishAuthor: 'Manik Bandyopadhyay',
    year: '1936',
    description:
      'পদ্মা পাড়ের জেলেদের জীবনসংগ্রাম, স্বপ্ন ও বাস্তবতার নির্মোহ চিত্রায়ণ নিয়ে রচিত কালজয়ী উপন্যাস।',
    coverAssetFilename: 'cover_padma_nodir_majhi_1798182832166.jpg',
    published: 1,
    isFeatured: 1,
    createdAt: '2026-12-10T09:00:00.000Z',
    pages: [
      {
        heading: 'Chapter I: Night on the Padma',
        subtitle: 'Lanterns on Dark Water',
        body: [
          'Across the wide rushing current of the Padma, dozens of',
          'small lanterns bobbed gently in the monsoon breeze as',
          'fishermen cast their nets for silver hilsa.',
          '',
          'Their wooden boats rose and fell against the dark tide,',
          'bound to a river that gave them livelihood and demanded',
          'ceaseless vigilance in return.',
        ],
      },
      {
        heading: 'Chapter II: Ketupur Village',
        subtitle: 'Life Along the Mudbank',
        body: [
          'At dawn, Kuber returned soaked to the skin with the',
          'night’s catch. Along the riverbank, life moved to the',
          'rhythm of changing tides, fragile roofs, and resilient',
          'dreams whispered under kerosene lamps.',
        ],
      },
      {
        heading: 'Chapter III: The Distant Island',
        subtitle: 'Hope Across the Horizon',
        body: [
          'Whenever Hossain Mian spoke of Moynadwip, the listeners',
          'imagined an untouched shore beyond scarcity and fear—',
          'a place where toil might finally carve a quiet home.',
        ],
      },
      {
        heading: 'Edition Details',
        subtitle: 'MobileBoi Free Digital Library',
        body: [
          'First published: 1936.',
          'Author: Manik Bandyopadhyay (1908 - 1956).',
          '',
          'Prepared for seamless online 3D flipbook reading and',
          'free PDF download on MobileBoi.',
        ],
      },
    ],
  },
  {
    slug: 'chander-pahar',
    title: 'চাঁদের পাহাড়',
    author: 'বিভূতিভূষণ বন্দ্যোপাধ্যায়',
    englishTitle: 'Chander Pahar (Mountain of the Moon)',
    englishAuthor: 'Bibhutibhushan Bandyopadhyay',
    year: '1937',
    description:
      'আফ্রিকার গভীর অরণ্য ও পর্বতমালায় শঙ্করের দুঃসাহসিক অভিযানের রোমাঞ্চকর উপন্যাস।',
    coverAssetFilename: 'cover_aranyak_1798182832594.jpg',
    published: 0,
    isFeatured: 0,
    createdAt: '2026-12-15T09:00:00.000Z',
    pages: [
      {
        heading: 'Draft Preview',
        subtitle: 'Unpublished Admin Record',
        body: [
          'This record is intentionally saved as an unpublished',
          'draft so administrators can test Publish, Unpublish,',
          'Edit, and Delete actions inside the MobileBoi Admin Panel.',
          '',
          'Unpublished books cannot be viewed or downloaded via',
          'public API endpoints.',
        ],
      },
      {
        heading: 'Chapter I: Departure for Africa',
        subtitle: 'Shankar’s Journey Begins',
        body: [
          'Leaving behind his small village in Bengal, young',
          'Shankar boarded a steamer bound for Mombasa, carrying',
          'an unyielding spirit and a map of vast unknown lands.',
        ],
      },
    ],
  },
];

async function generateStarterPdfBuffer(
  spec: StarterBookSpec,
  coverImageBytes: Buffer | null
): Promise<{ buffer: Buffer; pageCount: number }> {
  const doc = await PDFDocument.create();
  doc.setTitle(spec.englishTitle);
  doc.setAuthor(spec.englishAuthor);
  doc.setSubject('MobileBoi Free Digital Library Edition');
  doc.setProducer('MobileBoi Library');
  doc.setCreator('MobileBoi');

  const serifBold = await doc.embedFont(StandardFonts.TimesRomanBold);
  const serifRegular = await doc.embedFont(StandardFonts.TimesRoman);
  const serifItalic = await doc.embedFont(StandardFonts.TimesRomanItalic);

  const pageWidth = 432;
  const pageHeight = 612;
  const deepGreen = rgb(0, 0.21, 0.14);
  const ink = rgb(0.1, 0.11, 0.1);
  const muted = rgb(0.28, 0.33, 0.29);
  const paper = rgb(0.985, 0.99, 0.98);
  const rule = rgb(0.75, 0.79, 0.76);

  // Page 1: Illustrated Cover
  const coverPage = doc.addPage([pageWidth, pageHeight]);
  coverPage.drawRectangle({ x: 0, y: 0, width: pageWidth, height: pageHeight, color: paper });

  if (coverImageBytes) {
    try {
      const jpg = await doc.embedJpg(coverImageBytes);
      const dims = jpg.scaleToFit(pageWidth - 64, pageHeight - 160);
      coverPage.drawImage(jpg, {
        x: (pageWidth - dims.width) / 2,
        y: pageHeight - 40 - dims.height,
        width: dims.width,
        height: dims.height,
      });
    } catch {
      // Fallback frame if image embedding fails
      coverPage.drawRectangle({
        x: 40,
        y: 160,
        width: pageWidth - 80,
        height: pageHeight - 220,
        color: deepGreen,
      });
    }
  }

  coverPage.drawLine({
    start: { x: 48, y: 112 },
    end: { x: pageWidth - 48, y: 112 },
    thickness: 0.75,
    color: rule,
  });

  const titleText = spec.englishTitle;
  const titleWidth = serifBold.widthOfTextAtSize(titleText, 20);
  coverPage.drawText(titleText, {
    x: Math.max(36, (pageWidth - titleWidth) / 2),
    y: 80,
    size: 20,
    font: serifBold,
    color: deepGreen,
  });

  const authorText = `${spec.englishAuthor}  |  ${spec.year}`;
  const authorWidth = serifItalic.widthOfTextAtSize(authorText, 12);
  coverPage.drawText(authorText, {
    x: Math.max(36, (pageWidth - authorWidth) / 2),
    y: 56,
    size: 12,
    font: serifItalic,
    color: muted,
  });

  // Page 2: Title & Imprint Page
  const titlePage = doc.addPage([pageWidth, pageHeight]);
  titlePage.drawRectangle({ x: 0, y: 0, width: pageWidth, height: pageHeight, color: paper });
  titlePage.drawRectangle({
    x: 24,
    y: 24,
    width: pageWidth - 48,
    height: pageHeight - 48,
    borderColor: rule,
    borderWidth: 0.8,
  });

  const brandMark = 'MOBILEBOI DIGITAL LIBRARY';
  const brandW = serifRegular.widthOfTextAtSize(brandMark, 9);
  titlePage.drawText(brandMark, {
    x: (pageWidth - brandW) / 2,
    y: pageHeight - 120,
    size: 9,
    font: serifRegular,
    color: muted,
  });

  const mainTitleW = serifBold.widthOfTextAtSize(spec.englishTitle, 24);
  titlePage.drawText(spec.englishTitle, {
    x: Math.max(40, (pageWidth - mainTitleW) / 2),
    y: pageHeight / 2 + 30,
    size: 24,
    font: serifBold,
    color: deepGreen,
  });

  const mainAuthorW = serifItalic.widthOfTextAtSize(spec.englishAuthor, 15);
  titlePage.drawText(spec.englishAuthor, {
    x: Math.max(40, (pageWidth - mainAuthorW) / 2),
    y: pageHeight / 2 - 4,
    size: 15,
    font: serifItalic,
    color: ink,
  });

  titlePage.drawLine({
    start: { x: pageWidth / 2 - 40, y: pageHeight / 2 - 28 },
    end: { x: pageWidth / 2 + 40, y: pageHeight / 2 - 28 },
    thickness: 0.8,
    color: deepGreen,
  });

  const editionLine = `Free Reading Edition  •  First Published ${spec.year}`;
  const edW = serifRegular.widthOfTextAtSize(editionLine, 10);
  titlePage.drawText(editionLine, {
    x: Math.max(40, (pageWidth - edW) / 2),
    y: 86,
    size: 10,
    font: serifRegular,
    color: muted,
  });

  // Interior Content Pages
  spec.pages.forEach((p, idx) => {
    const page = doc.addPage([pageWidth, pageHeight]);
    page.drawRectangle({ x: 0, y: 0, width: pageWidth, height: pageHeight, color: paper });

    // Running header
    page.drawText(spec.englishTitle, {
      x: 42,
      y: pageHeight - 40,
      size: 9,
      font: serifItalic,
      color: muted,
    });
    const pageNumStr = String(idx + 3).padStart(2, '0');
    page.drawText(pageNumStr, {
      x: pageWidth - 54,
      y: pageHeight - 40,
      size: 9,
      font: serifRegular,
      color: muted,
    });
    page.drawLine({
      start: { x: 42, y: pageHeight - 48 },
      end: { x: pageWidth - 42, y: pageHeight - 48 },
      thickness: 0.5,
      color: rule,
    });

    // Heading
    let cursorY = pageHeight - 102;
    page.drawText(p.heading, {
      x: 42,
      y: cursorY,
      size: 18,
      font: serifBold,
      color: deepGreen,
    });
    cursorY -= 20;

    if (p.subtitle) {
      page.drawText(p.subtitle, {
        x: 42,
        y: cursorY,
        size: 11,
        font: serifItalic,
        color: muted,
      });
      cursorY -= 34;
    } else {
      cursorY -= 16;
    }

    // Body lines
    for (const line of p.body) {
      if (line === '') {
        cursorY -= 14;
        continue;
      }
      page.drawText(line, {
        x: 42,
        y: cursorY,
        size: 12,
        font: serifRegular,
        color: ink,
      });
      cursorY -= 21;
    }

    // Footer rule
    page.drawLine({
      start: { x: 42, y: 48 },
      end: { x: pageWidth - 42, y: 48 },
      thickness: 0.5,
      color: rule,
    });
    page.drawText('MobileBoi  •  Free Digital Library', {
      x: 42,
      y: 34,
      size: 8.5,
      font: serifRegular,
      color: muted,
    });
  });

  const bytes = await doc.save();
  return { buffer: Buffer.from(bytes), pageCount: doc.getPageCount() };
}

export async function seedStarterBooksIfEmpty(): Promise<void> {
  const db = loadDb();
  if (db.books.length > 0) {
    return;
  }

  const assetsDir = path.resolve(process.cwd(), 'src/assets/images');

  for (const spec of STARTER_BOOKS) {
    const coverKey = `covers/${spec.slug}.jpg`;
    const pdfKey = `books/${spec.slug}.pdf`;
    const destCoverPath = resolveStoragePath(coverKey);
    const destPdfPath = resolveStoragePath(pdfKey);

    if (!destCoverPath || !destPdfPath) {
      continue;
    }

    let coverBytes: Buffer | null = null;
    const srcCoverPath = path.join(assetsDir, spec.coverAssetFilename);
    if (fs.existsSync(srcCoverPath)) {
      coverBytes = fs.readFileSync(srcCoverPath);
      fs.writeFileSync(destCoverPath, coverBytes);
    }

    const { buffer: pdfBuffer, pageCount } = await generateStarterPdfBuffer(spec, coverBytes);
    fs.writeFileSync(destPdfPath, pdfBuffer);

    db.counters.books += 1;
    db.books.push({
      id: db.counters.books,
      slug: spec.slug,
      title: spec.title,
      author: spec.author,
      description: spec.description,
      cover_key: coverKey,
      pdf_key: pdfKey,
      page_count: pageCount,
      published: spec.published,
      is_featured: spec.isFeatured,
      created_at: spec.createdAt,
      updated_at: spec.createdAt,
    });
  }

  saveDb(db);
}
