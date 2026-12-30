import {count, eq} from 'drizzle-orm';
import {db} from './index.ts';
import {
  culturalArticles,
  sources,
  dictionaryEntries,
  locations,
  museumArtifacts,
  archiveCapsules,
  learningLessons,
} from './schema.ts';

const IMAGES = {
  coast: '/src/assets/images/cartoon_muna_napabale_1798625939342.jpg',
  tenun: '/src/assets/images/cartoon_muna_tenun_1798625940474.jpg',
  cave: '/src/assets/images/cartoon_liang_kabori_1798625938783.jpg',
  lagoon: '/src/assets/images/cartoon_muna_napabale_1798625939342.jpg',
  culinary: '/src/assets/images/cartoon_muna_kuliner_1798625939651.jpg',
  artifact: '/src/assets/images/cartoon_muna_artifact_1798625941704.jpg',
  dance: '/src/assets/images/cartoon_muna_dance_1798625941758.jpg',
};

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeedIfEmpty().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function enrichExistingRecords(): Promise<void> {
  // Update existing rows to cartoon storybook illustrations idempotently
  const imageUpdates: Array<[string, string]> = [
    ['asal-usul-dan-karst-muna', IMAGES.coast],
    ['situs-prasejarah-liang-kabori', IMAGES.cave],
    ['tenun-bheta-bhadu-kampurui', IMAGES.tenun],
    ['kuliner-kabuto-dan-kambuse', IMAGES.culinary],
    ['kaghati-layang-layang-tradisional', IMAGES.coast],
    ['tarian-tradisional-muna-pendahuluan', IMAGES.dance],
    ['musik-tradisional-dan-lagu-daerah', IMAGES.artifact],
    ['danau-napabale-destinasi-karst', IMAGES.lagoon],
    ['bahasa-muna-struktur-dan-dialek', IMAGES.cave],
    ['adat-tata-krama-masyarakat-muna', IMAGES.tenun],
    ['cerita-rakyat-dan-sastra-lisan', IMAGES.cave],
    ['tokoh-dan-standar-genealogi', IMAGES.artifact],
  ];
  for (const [slug, img] of imageUpdates) {
    await db
      .update(culturalArticles)
      .set({imageUrl: img})
      .where(eq(culturalArticles.slug, slug));
  }

  // Ensure locations and artifacts also show cartoon artwork
  await db.update(locations).set({imageUrl: IMAGES.cave}).where(eq(locations.name, 'Gua Liang Kabori'));
  await db.update(locations).set({imageUrl: IMAGES.lagoon}).where(eq(locations.name, 'Danau Napabale'));
  await db.update(locations).set({imageUrl: IMAGES.coast}).where(eq(locations.name, 'Pantai Meleura'));
  await db.update(locations).set({imageUrl: IMAGES.coast}).where(eq(locations.name, 'Raha (Pusat Kabupaten Muna)'));
  await db.update(locations).set({imageUrl: IMAGES.cave}).where(eq(locations.name, 'Kawasan Sejarah Kotano Wuna'));
  await db.update(locations).set({imageUrl: IMAGES.coast}).where(eq(locations.name, 'Pantai Walengkabola'));
  await db.update(locations).set({imageUrl: IMAGES.tenun}).where(eq(locations.name, 'Sentra Penutur Dialek Muna Barat & Tiworo'));

  await db.update(museumArtifacts).set({imageUrl: IMAGES.artifact});
  await db.update(museumArtifacts).set({imageUrl: IMAGES.cave}).where(eq(museumArtifacts.modelType, 'stone_tablet'));
  await db.update(museumArtifacts).set({imageUrl: IMAGES.tenun}).where(eq(museumArtifacts.modelType, 'woven_headdress'));

  await db.update(archiveCapsules).set({imageUrl: IMAGES.coast, compareImageUrl: IMAGES.lagoon}).where(eq(archiveCapsules.category, 'Kehidupan Maritim'));
  await db.update(archiveCapsules).set({imageUrl: IMAGES.tenun, compareImageUrl: IMAGES.artifact}).where(eq(archiveCapsules.category, 'Tekstil & Kerajinan'));
  await db.update(archiveCapsules).set({imageUrl: IMAGES.cave, compareImageUrl: IMAGES.lagoon}).where(eq(archiveCapsules.category, 'Cagar Budaya'));

  // Insert expanded verified cultural articles if missing
  const extraArticles = [
    {
      slug: 'tari-linda-dan-kabhanti-modero-muna',
      moduleKey: 'tarian',
      subcategory: 'Tari Tradisional Muna',
      title: 'Tari Linda & Kabhanti Modero: Gerak Sakral & Kebersamaan Muna',
      titleEn: 'Tari Linda & Kabhanti Modero: Sacred Dance & Community Joy',
      titleMuna: 'Lindo bhake Kabhanti Modero',
      summary:
        'Tari Linda yang ditampilkan pada puncak upacara adat Karia sejak abad ke-16 serta tari rakyat massal Kabhanti Modero yang diiringi pantun bahasa Muna.',
      imageUrl: IMAGES.dance,
      mediaRights: 'Dokumentasi Editorial WUNA · Sumber: Jurnal ISI Yogyakarta & UGM',
      authorName: 'Tim Seni Pertunjukan WUNA',
      verificationStatus: 'verified_document',
      status: 'published',
      readingMinutes: 5,
      tags: ['Tari Linda', 'Karia', 'Kabhanti Modero', 'Tarian Muna'],
      content: [
        {
          type: 'paragraph',
          text: 'Tari Linda merupakan tarian tradisional khas masyarakat Suku Muna di Sulawesi Tenggara yang telah dikenal sejak sekitar abad ke-16. Tarian ini ditampilkan pada puncak upacara adat Karia (prosesi pingitan dan peralihan kedewasaan gadis remaja Muna) sebagai simbol penyucian diri, ungkapan syukur, serta doa keselamatan.',
        },
        {
          type: 'heading',
          heading: 'Ciri Gerak Tari Linda',
        },
        {
          type: 'paragraph',
          text: 'Gerakan tangan dan selendang dalam Tari Linda kerap dimaknai menyerupai burung walet yang terbang anggun. Pertunjukannya diiringi tabuhan gendang dan gong tradisional dengan busana adat Muna yang rapi.',
        },
        {
          type: 'heading',
          heading: 'Kabhanti Modero',
        },
        {
          type: 'paragraph',
          text: 'Selain tarian upacara, masyarakat Muna mengenal Kabhanti Modero — tarian rakyat berkelompok dengan bergandengan tangan membentuk lingkaran. Tarian ini diiringi kabhanti (berbalas pantun berbahasa Muna) dalam suasana pesta panen, syukuran, dan kebersamaan warga.',
        },
        {
          type: 'quote',
          text: 'Catatan ketelitian budaya: Tari Lariangi berasal dari kawasan Kaledupa (Wakatobi), bukan tarian inti asli Muna, sehingga dipisahkan dengan tegas dari arsip tari Suku Muna.',
        },
      ],
    },
    {
      slug: 'lapa-lapa-katumbu-kasoami-muna',
      moduleKey: 'kuliner',
      subcategory: 'Ragam Kuliner Khas',
      title: 'Lapa-Lapa, Katumbu, dan Kasoami Khas Pulau Muna',
      titleEn: 'Lapa-Lapa, Katumbu, and Kasoami of Muna Island',
      titleMuna: 'Lapa-lapa, Katumbu, bhake Kasoami',
      summary:
        'Lengkapan sajian khas Muna selain kabuto dan kambuse: olahan beras santan berbungkus janur, adonan jagung berbungkus kelobot, dan singkong kukus kerucut.',
      imageUrl: IMAGES.culinary,
      mediaRights: 'Dokumentasi Editorial WUNA · Referensi kuliner Sulawesi Tenggara',
      authorName: 'Tim Kuliner Budaya WUNA',
      verificationStatus: 'verified_document',
      status: 'published',
      readingMinutes: 5,
      tags: ['Lapa-lapa', 'Katumbu', 'Kasoami', 'Kuliner Muna'],
      content: [
        {
          type: 'paragraph',
          text: 'Kekayaan dapur tradisional Muna bertumpu pada hasil bumi tanah kapur dan pesisir laut. Selain kabuto dan kambuse, ada tiga hidangan ikonik yang lekat dengan keseharian dan upacara adat.',
        },
        {
          type: 'list',
          items: [
            'Lapa-Lapa: beras atau ketan yang dimasak santan setengah matang, dibungkus janur (daun kelapa muda) berbentuk lonjong, lalu direbus kembali hingga gurih. Lazim dihidangkan saat hari raya dan acara adat bersama ikan asin.',
            'Katumbu: olahan jagung muda atau tua yang dihaluskan, dibumbui gurih atau gula merah (katumbu gola), lalu dibungkus kulit/kelobot jagung dan dimasak hingga harum.',
            'Kasoami: singkong parut yang diperas airnya, dibentuk kerucut seperti tumpeng menggunakan cetakan tradisional, dan dikukus sampai pulen. Nikmat disantap bersama ikan bakar dan sambal dabu-dabu atau ikan kuah.',
          ],
        },
      ],
    },
    {
      slug: 'pantai-meleura-desa-wisata-muna',
      moduleKey: 'wisata',
      subcategory: 'Pantai & Desa Wisata',
      title: 'Pantai Meleura: Gugusan Karst & Pasir Putih di Lohia',
      titleEn: 'Meleura Beach: Karst Islets and White Sand in Lohia',
      titleMuna: 'Meleura',
      summary:
        'Profil Desa Wisata Meleura (tercatat di Jadesta Kemenparekraf) yang terkenal dengan air jernih, tebing cadas karst, pasir putih, dan perahu sewa warga.',
      imageUrl: IMAGES.lagoon,
      mediaRights: 'Dokumentasi Editorial WUNA · Sumber: Jadesta Kemenparekraf',
      authorName: 'Tim Wisata Budaya WUNA',
      verificationStatus: 'verified_document',
      status: 'published',
      readingMinutes: 4,
      tags: ['Pantai Meleura', 'Desa Wisata', 'Lohia', 'Jadesta'],
      content: [
        {
          type: 'paragraph',
          text: 'Terletak di Desa Lakarinta, Kecamatan Lohia (sekitar 15 km dari Kota Raha), Pantai Meleura merupakan salah satu ikon bahari Kabupaten Muna yang tergabung dalam jejaring Desa Wisata Jadesta Kementerian Pariwisata.',
        },
        {
          type: 'list',
          items: [
            'Daya tarik utama: hamparan pasir putih, air laut jernih berwarna pirus, serta gugusan batu karst hijau yang menyerupai miniatur kepulauan.',
            'Fasilitas: area parkir, gazebo tepi pantai, toilet umum, kios suvenir, pilihan homestay warga, dan sewa perahu tradisional.',
            'Etika wisata: jaga kebersihan pantai, tidak menginjak karang hidup, dan dukung ekonomi pelaku wisata Desa Lakarinta.',
          ],
        },
      ],
    },
    {
      slug: 'legenda-wa-ode-kamomoose-la-ode-wuna',
      moduleKey: 'sastra',
      subcategory: 'Cerita Rakyat & Legenda',
      title: 'Cerita Rakyat Wa Ode Kamomoose & La Ode Wuna',
      titleEn: 'Folktale of Wa Ode Kamomoose & La Ode Wuna',
      titleMuna: 'Wa Ode Kamomoose bhake La Ode Wuna',
      summary:
        'Kisah tradisi lisan paling ikonik dari Pulau Muna mengenai tujuh bidadari di Fotuno Rete, bunga yang tak mekar, dan pesan nilai moral kesabaran serta adat.',
      imageUrl: IMAGES.cave,
      mediaRights: 'Ilustrasi Dongeng WUNA · Tradisi Lisan Muna (bahasamuna.org)',
      authorName: 'Tim Sastra Lisan WUNA',
      verificationStatus: 'oral_tradition',
      status: 'published',
      readingMinutes: 6,
      tags: ['Wa Ode Kamomoose', 'La Ode Wuna', 'Fotuno Rete', 'Cerita Rakyat'],
      content: [
        {
          type: 'quote',
          text: 'Penanda penting: kisah ini merupakan cerita rakyat (tradisi lisan), bukan dokumen historiografi primer.',
        },
        {
          type: 'paragraph',
          text: 'Dalam tradisi lisan masyarakat Muna, kisah Wa Ode Kamomoose (sering disebut Wa Ode Kamomono Kamba) bertaut dengan legenda turunnya tujuh bidadari di hulu sungai Fotuno Rete. Raja yang kala itu menyembunyikan selendang salah seorang bidadari akhirnya melepaskannya setelah sebuah janji diucapkan.',
        },
        {
          type: 'paragraph',
          text: 'Tak lama kemudian lahirlah seorang putri berparas sangat cantik namun tidak seperti manusia pada umumnya, sehingga diberi nama Wa Ode Kamomoose yang bermakna bunga yang tidak mekar. Dua tahun berselang, lahir pula adiknya, La Ode Wuna, dengan kisah kesaktian yang melegenda.',
        },
        {
          type: 'paragraph',
          text: 'Masyarakat Muna mewariskan kisah kakak beradik ini bukan sebagai dongeng semata, melainkan pengingat akan pentingnya menjaga janji, menghormati perbedaan, dan patuh pada nilai adat istiadat.',
        },
      ],
    },
    {
      slug: 'sejarah-kerajaan-muna-la-eli-sugi-manuru',
      moduleKey: 'sejarah',
      subcategory: 'Sejarah Kerajaan',
      title: 'Kerajaan Muna: Kotano Wuna, La Eli, dan Sugi Manuru',
      titleEn: 'Kingdom of Muna: Kotano Wuna, La Eli, and Sugi Manuru',
      titleMuna: 'Keraa Wuna bhake Kotano Wuna',
      summary:
        'Ringkasan lintasan sejarah Kerajaan Muna yang berpusat di Kotano Wuna (Tongkuno), kepemimpinan awal La Eli, hingga masuknya Islam pada masa Sugi Manuru.',
      imageUrl: IMAGES.coast,
      mediaRights: 'Dokumentasi Editorial WUNA · Sumber literatur sejarah Sulawesi Tenggara',
      authorName: 'Dewan Kurasi Sejarah WUNA',
      verificationStatus: 'academic_interpretation',
      status: 'published',
      readingMinutes: 6,
      tags: ['La Eli', 'Sugi Manuru', 'Kotano Wuna', 'Kerajaan Muna'],
      content: [
        {
          type: 'paragraph',
          text: 'Sebelum bersatu menjadi kerajaan terpusat, wilayah Pulau Muna terdiri dari beberapa kampung adat (seperti Tongkuno, Barangka, Lindo, dan Wapepi) yang dipimpin para tetua adat (Kamokula). Kerajaan Muna (Wuna) diperkirakan mulai terbentuk pada awal abad ke-13 (sekitar tahun 1210 M menurut sejumlah literatur sejarah lokal).',
        },
        {
          type: 'paragraph',
          text: 'Raja pertama yang dikenal luas dalam tradisi historiografi Muna adalah La Eli dengan gelar Bheteno ne Tombula. Pusat pemerintahan awalnya berada di kawasan Kotano Wuna (Kecamatan Tongkuno) yang dikenal memiliki struktur benteng batu tradisional.',
        },
        {
          type: 'paragraph',
          text: 'Islam mulai diterima secara resmi di Kerajaan Muna pada masa pemerintahan Raja Muna ke-6, Sugi Manuru (diperkirakan sekitar 1527 M). Sejak itu, hukum adat (Sarano Wuna) diselaraskan dengan nilai-nilai Islam.',
        },
        {
          type: 'quote',
          text: 'Tanggal tepat sebelum abad ke-16 bersifat perkiraan dari rekonstruksi naskah dan tradisi lisan; WUNA menandainya sebagai Interpretasi Akademik.',
        },
      ],
    },
  ];

  for (const art of extraArticles) {
    const exists = await db
      .select({id: culturalArticles.id})
      .from(culturalArticles)
      .where(eq(culturalArticles.slug, art.slug))
      .limit(1);
    if (!exists[0]) {
      const [inserted] = await db
        .insert(culturalArticles)
        .values({
          ...art,
          verificationStatus: art.verificationStatus as 'verified_document' | 'academic_interpretation' | 'oral_tradition' | 'unverified',
          status: 'published',
        })
        .returning();
      if (inserted) {
        await db.insert(sources).values({
          articleId: inserted.id,
          title: art.slug.includes('meleura')
            ? 'Profil Desa Wisata Meleura — Jadesta Kemenparekraf'
            : art.slug.includes('linda')
            ? 'Kajian Tari Linda Suku Muna (ISI / UGM)'
            : art.slug.includes('kamomoose')
            ? 'Dokumentasi Sastra Lisan Muna (bahasamuna.org)'
            : art.slug.includes('lapa')
            ? 'Dokumentasi Pangan Tradisional Kabupaten Muna'
            : 'Referensi Sejarah Kerajaan Muna & Kotano Wuna',
          authorOrInstitution: art.slug.includes('meleura')
            ? 'Kementerian Pariwisata & Ekonomi Kreatif RI'
            : art.slug.includes('linda')
            ? 'Publikasi Akademik Seni Pertunjukan'
            : 'Arsip Terbuka Budaya Muna',
          sourceType: art.slug.includes('kamomoose') ? 'oral_interview' : 'academic',
          yearPublished: 'Referensi Terbuka',
          notes: art.summary,
        });
      }
    }
  }

  // Add extra essential Muna dictionary entries if not present
  const extraWords = [
    {
      munaWord: 'Karia',
      indonesianTranslation: 'Upacara adat pingitan / kedewasaan remaja putri Muna',
      englishTranslation: 'Traditional Muna coming-of-age seclusion ceremony',
      pronunciation: '/ka.ri.a/',
      dialectRegion: 'Umum',
      partOfSpeech: 'Nomina',
      exampleMuna: 'Tari Linda bhake Karia',
      exampleId: 'Tari Linda pada upacara Karia',
      verificationStatus: 'verified_document',
      sourceNote: 'Literatur adat dan seni pertunjukan Muna',
      status: 'approved',
    },
    {
      munaWord: 'Kabhanti',
      indonesianTranslation: 'Tradisi berbalas pantun / puisi lisan dalam bahasa Muna',
      englishTranslation: 'Traditional Muna call-and-response oral poetry',
      pronunciation: '/ka.bʰan.ti/',
      dialectRegion: 'Umum',
      partOfSpeech: 'Nomina',
      exampleMuna: 'Kabhanti Modero',
      exampleId: 'Pantun lagu pengiring tari Modero',
      verificationStatus: 'verified_document',
      sourceNote: 'Publikasi sastra lisan Universitas Halu Oleo',
      status: 'approved',
    },
    {
      munaWord: 'Lapa-lapa',
      indonesianTranslation: 'Olahan beras atau ketan santan dibungkus janur lalu direbus',
      englishTranslation: 'Coconut-milk rice wrapped in young palm leaf',
      pronunciation: '/la.pa.la.pa/',
      dialectRegion: 'Umum',
      partOfSpeech: 'Nomina',
      exampleMuna: 'Lapa-lapa bhake ikan asin',
      exampleId: 'Lapa-lapa dengan ikan asin',
      verificationStatus: 'verified_document',
      sourceNote: 'Dokumentasi kuliner khas Sulawesi Tenggara',
      status: 'approved',
    },
    {
      munaWord: 'Katumbu',
      indonesianTranslation: 'Olahan jagung dibungkus kelobot (kulit jagung) gurih atau manis',
      englishTranslation: 'Savory or sweet corn wrapped in corn husk',
      pronunciation: '/ka.tum.bu/',
      dialectRegion: 'Umum',
      partOfSpeech: 'Nomina',
      exampleMuna: 'Katumbu gola',
      exampleId: 'Katumbu rasa manis gula merah',
      verificationStatus: 'verified_document',
      sourceNote: 'Dokumentasi kuliner tradisional Muna',
      status: 'approved',
    },
    {
      munaWord: 'Kasoami',
      indonesianTranslation: 'Olahan singkong parut kukus berbentuk kerucut',
      englishTranslation: 'Cone-shaped steamed grated cassava',
      pronunciation: '/ka.so.a.mi/',
      dialectRegion: 'Umum',
      partOfSpeech: 'Nomina',
      exampleMuna: 'Kasoami bhake ikan bakar',
      exampleId: 'Kasoami dengan ikan bakar',
      verificationStatus: 'verified_document',
      sourceNote: 'Dokumentasi kuliner pesisir Muna',
      status: 'approved',
    },
    {
      munaWord: 'Sarano Wuna',
      indonesianTranslation: 'Hukum dan tatanan adat istiadat Kerajaan/Masyarakat Muna',
      englishTranslation: 'Customary governance and law of Wuna',
      pronunciation: '/sa.ra.no wu.na/',
      dialectRegion: 'Umum',
      partOfSpeech: 'Frasa Nomina',
      exampleMuna: 'Adati Sarano Wuna',
      exampleId: 'Tatanan adat Sarano Wuna',
      verificationStatus: 'academic_interpretation',
      sourceNote: 'Kajian hukum adat dan pemerintahan lokal Muna',
      status: 'approved',
    },
  ];
  for (const w of extraWords) {
    const exists = await db
      .select({id: dictionaryEntries.id})
      .from(dictionaryEntries)
      .where(eq(dictionaryEntries.munaWord, w.munaWord))
      .limit(1);
    if (!exists[0]) {
      await db.insert(dictionaryEntries).values(w);
    }
  }
}

async function runSeedIfEmpty(): Promise<void> {
  const existingArticles = await db.select({value: count()}).from(culturalArticles);
  if ((existingArticles[0]?.value ?? 0) > 0) {
    await enrichExistingRecords();
    return;
  }

  console.log('Seeding initial verified WUNA cultural records...');

  const insertedArticles = await db
    .insert(culturalArticles)
    .values([
      {
        slug: 'asal-usul-dan-karst-muna',
        moduleKey: 'sejarah',
        subcategory: 'Kerajaan & Asal-Usul',
        title: 'Kerajaan Wuna dan Bentang Karst Pulau Muna',
        titleEn: 'The Kingdom of Wuna and the Karst Landscape of Muna Island',
        titleMuna: 'Keraa Wuna bhake Wite Muna',
        summary:
          'Gambaran umum pembentukan identitas Wuna (Muna), keterkaitan bentang alam karst dengan permukiman awal, serta catatan akademik mengenai perlunya verifikasi arsip tertulis dan tradisi lisan.',
        imageUrl: IMAGES.coast,
        mediaRights: 'Dokumentasi Editorial WUNA — Ilustrasi Bentang Alam Muna',
        authorName: 'Tim Kurasi WUNA',
        verificationStatus: 'academic_interpretation',
        status: 'published',
        readingMinutes: 6,
        tags: ['Kerajaan Wuna', 'Sejarah', 'Karst', 'Kotano Wuna'],
        content: [
          {
            type: 'paragraph',
            text: 'Nama Wuna dikenal dalam tradisi masyarakat setempat sebagai sebutan asli untuk wilayah dan kerajaan yang kini secara administratif dikenal sebagai Kabupaten Muna dan sekitarnya di Sulawesi Tenggara. Lanskap batu kapur (karst) yang membentang di bagian tengah hingga pesisir pulau sangat memengaruhi pola permukiman, pertanian tadah hujan, dan tradisi maritim masyarakatnya.',
          },
          {
            type: 'heading',
            heading: 'Membedakan Fakta Sejarah dan Tradisi Lisan',
          },
          {
            type: 'paragraph',
            text: 'Dalam studi sejarah Muna, sejumlah kisah awal mengenai asal-usul masyarakat dan masa pembentukan pemerintahan kerajaan hidup dalam tradisi lisan lintas generasi. WUNA membedakan secara tegas antara catatan arsip kolonial atau publikasi akademik yang dapat ditelusuri dengan tuturan lisan yang masih terus didokumentasikan dan diuji silang bersama budayawan lokal.',
          },
          {
            type: 'quote',
            text: 'Tanggal pasti pemerintahan awal dan rincian genealogi yang tidak memiliki bukti dokumen primer ditandai secara terbuka dalam arsip ini sebagai tradisi lisan yang memerlukan verifikasi lebih lanjut.',
          },
          {
            type: 'heading',
            heading: 'Sistem Sosial dan Pesisir',
          },
          {
            type: 'paragraph',
            text: 'Posisi geografis Pulau Muna yang berada di jalur perairan Sulawesi Tenggara membentuk hubungan niaga dan interaksi budaya dengan wilayah kepulauan di sekitarnya, tanpa menghapus kekhasan bahasa, sistem adat, maupun struktur sosial masyarakat Wuna sendiri.',
          },
        ],
      },
      {
        slug: 'situs-prasejarah-liang-kabori',
        moduleKey: 'sejarah',
        subcategory: 'Situs Sejarah',
        title: 'Liang Kabori dan Jejak Seni Cadas Prasejarah',
        titleEn: 'Liang Kabori and Traces of Prehistoric Rock Art',
        titleMuna: 'Liang Kabori',
        summary:
          'Dokumentasi gua karst di wilayah Lohia yang menyimpan lukisan cadas berwarna merah kecokelatan yang menggambarkan kehidupan awal, perahu, dan simbol satwa.',
        imageUrl: IMAGES.cave,
        mediaRights: 'Dokumentasi Editorial WUNA — Ilustrasi Gua Karst',
        authorName: 'Arsip Arkeologi WUNA',
        verificationStatus: 'verified_document',
        status: 'published',
        readingMinutes: 5,
        tags: ['Liang Kabori', 'Prasejarah', 'Arkeologi', 'Lohia'],
        content: [
          {
            type: 'paragraph',
            text: 'Gua Liang Kabori di Kecamatan Lohia, Pulau Muna, merupakan salah satu situs arkeologi penting di Sulawesi Tenggara. Dinding-dinding gua kapurnya memuat beragam lukisan cadas (rock art) berwarna merah kecokelatan yang telah diteliti oleh lembaga arkeologi dan peneliti sejarah.',
          },
          {
            type: 'heading',
            heading: 'Ragam Motif pada Dinding Gua',
          },
          {
            type: 'list',
            items: [
              'Sosok manusia dalam posisi berburu maupun berkumpul.',
              'Bentuk perahu yang mencerminkan kedekatan awal dengan kehidupan maritim.',
              'Gambar hewan dan motif geometris yang sedang dikaji maknanya oleh para arkeolog.',
              'Jejak telapak tangan dan figur simbolik pada beberapa sudut gua karst sekitar.',
            ],
          },
          {
            type: 'paragraph',
            text: 'Karena sifatnya yang rapuh terhadap sentuhan tangan, kelembapan, dan vandalisme, pengunjung dianjurkan tidak menyentuh permukaan dinding bergambar dan mematuhi panduan konservasi cagar budaya.',
          },
        ],
      },
      {
        slug: 'tenun-bheta-bhadu-kampurui',
        moduleKey: 'pakaian',
        subcategory: 'Busana Tradisional',
        title: 'Bhadu, Bheta, dan Kampurui dalam Busana Adat Muna',
        titleEn: 'Bhadu, Bheta, and Kampurui in Traditional Muna Attire',
        titleMuna: 'Bhadu, Bheta, bhake Kampurui',
        summary:
          'Pengenalan komponen utama pakaian adat masyarakat Muna, mulai dari baju tradisional (bhadu), sarung tenun (bheta), hingga ikat kepala pria (kampurui).',
        imageUrl: IMAGES.tenun,
        mediaRights: 'Dokumentasi Editorial WUNA — Ilustrasi Tenun Tradisional',
        authorName: 'Tim Dokumentasi Tekstil WUNA',
        verificationStatus: 'academic_interpretation',
        status: 'published',
        readingMinutes: 5,
        tags: ['Pakaian Adat', 'Bheta', 'Bhadu', 'Kampurui', 'Tenun Muna'],
        content: [
          {
            type: 'paragraph',
            text: 'Busana adat Muna memperlihatkan keselarasan antara fungsi keseharian, etika berpenampilan dalam upacara, dan keahlian menenun masyarakat setempat. Tiga unsur utama yang paling dikenal adalah bhadu (baju), bheta (sarung tenun), dan kampurui (ikat kepala tradisional laki-laki).',
          },
          {
            type: 'heading',
            heading: 'Komponen Utama',
          },
          {
            type: 'list',
            items: [
              'Bheta: sarung tenun tradisional yang digunakan dalam berbagai kegiatan adat dan keluarga; ragam motifnya bervariasi menurut penenun dan wilayah.',
              'Bhadu: baju atau atasan tradisional untuk laki-laki maupun perempuan dengan potongan yang disesuaikan dengan jenis acara adat.',
              'Kampurui: kain penutup kepala lipat untuk laki-laki yang dikenakan dengan aturan lipatan tertentu; rincian makna tiap variasi lipatan masih perlu dokumentasi langsung dari tetua adat.',
            ],
          },
          {
            type: 'paragraph',
            text: 'Dokumentasi filosofi warna, aksesori logam, dan perbedaan penggunaan antar strata acara adat akan terus diperbarui melalui wawancara resmi dengan penenun dan pemangku adat Muna.',
          },
        ],
      },
      {
        slug: 'kuliner-kabuto-dan-kambuse',
        moduleKey: 'kuliner',
        subcategory: 'Makanan Tradisional',
        title: 'Kabuto dan Kambuse: Pangan Pokok Tanah Karst Muna',
        titleEn: 'Kabuto and Kambuse: Staple Foods of the Muna Karst',
        titleMuna: 'Kabuto bhake Kambuse',
        summary:
          'Mengenal tradisi pangan lokal berbasis ubi kayu dan jagung yang tumbuh subur di tanah berbatu kapur Muna serta maknanya dalam ketahanan pangan masyarakat.',
        imageUrl: IMAGES.culinary,
        mediaRights: 'Dokumentasi Editorial WUNA — Ilustrasi Kuliner Pesisir',
        authorName: 'Tim Kuliner Budaya WUNA',
        verificationStatus: 'verified_document',
        status: 'published',
        readingMinutes: 4,
        tags: ['Kuliner Muna', 'Kabuto', 'Kambuse', 'Ubi Kayu'],
        content: [
          {
            type: 'paragraph',
            text: 'Karakter tanah kapur Pulau Muna menjadikan ubi kayu dan jagung sebagai bagian penting dalam tradisi pangan lokal. Dua hidangan tradisional yang sangat lekat dengan identitas kuliner Muna adalah kabuto dan kambuse.',
          },
          {
            type: 'heading',
            heading: 'Kabuto',
          },
          {
            type: 'paragraph',
            text: 'Kabuto dibuat dari ubi kayu (singkong) yang dikupas, dikeringkan secara alami di bawah sinar matahari hingga mengering, kemudian dibersihkan dan dikukus sampai empuk. Secara tradisional, kabuto disajikan bersama parutan kelapa dan ikan laut bakar atau goreng.',
          },
          {
            type: 'heading',
            heading: 'Kambuse',
          },
          {
            type: 'paragraph',
            text: 'Kambuse adalah olahan jagung kering yang direbus hingga lunak bersama campuran kapur sirih atau abu dapur sesuai cara pengolahan tradisional agar kulit arinya terlepas. Biasanya disantap sebagai pangan pokok pendamping sayur daun kelor dan ikan segar.',
          },
        ],
      },
      {
        slug: 'kaghati-layang-layang-tradisional',
        moduleKey: 'kehidupan',
        subcategory: 'Permainan & Teknologi Tradisional',
        title: 'Kaghati: Layang-Layang Daun Kolope Khas Muna',
        titleEn: 'Kaghati: The Traditional Kolope-Leaf Kite of Muna',
        titleMuna: 'Kaghati',
        summary:
          'Dokumentasi tradisi pembuatan dan penerbangan kaghati, layang-layang tradisional Muna dari daun kolope (gadung), bilah bambu, dan serat nanas hutan.',
        imageUrl: IMAGES.coast,
        mediaRights: 'Dokumentasi Editorial WUNA',
        authorName: 'Tim Pengetahuan Lokal WUNA',
        verificationStatus: 'verified_document',
        status: 'published',
        readingMinutes: 5,
        tags: ['Kaghati', 'Kolope', 'Permainan Tradisional', 'Teknologi Lokal'],
        content: [
          {
            type: 'paragraph',
            text: 'Kaghati merupakan layang-layang tradisional masyarakat Muna yang dikenal luas hingga tingkat internasional. Berbeda dengan layang-layang kertas atau plastik modern, kaghati dirangkai menggunakan bahan-bahan alami yang tumbuh di lingkungan Pulau Muna.',
          },
          {
            type: 'heading',
            heading: 'Bahan Alami Utama',
          },
          {
            type: 'list',
            items: [
              'Daun kolope (umbi gadung liar) yang dirangkai dan dikeringkan sebagai layar layang-layang.',
              'Bilah bambu yang diraut lentur sebagai rangka penyangga.',
              'Serat daun nanas hutan yang dipilin sebagai tali pengikat dan penarik.',
            ],
          },
          {
            type: 'paragraph',
            text: 'Kaghati tidak hanya dipandang sebagai permainan musim angin, melainkan juga wujud pengetahuan lingkungan, kerja sama komunitas, dan keterampilan kerajinan tangan masyarakat Muna. Informasi mengenai kaitan awal kaghati dengan lukisan gua Liang Kabori dicatat sebagai interpretasi akademik yang masih terus ditelaah peneliti.',
          },
        ],
      },
      {
        slug: 'tarian-tradisional-muna-pendahuluan',
        moduleKey: 'tarian',
        subcategory: 'Kesenian Tari',
        title: 'Pengantar Tarian Tradisional Masyarakat Muna',
        titleEn: 'Introduction to Traditional Dances of Muna',
        titleMuna: 'Lindo bhake Tari Adat Wuna',
        summary:
          'Dokumentasi awal ragam tari penyambutan dan pertunjukan masyarakat Muna beserta catatan pentingnya menjaga perbedaan dengan kesenian daerah tetangga.',
        imageUrl: IMAGES.tenun,
        mediaRights: 'Dokumentasi Editorial WUNA — Memerlukan Foto Lapangan',
        authorName: 'Tim Seni Pertunjukan WUNA',
        verificationStatus: 'oral_tradition',
        status: 'published',
        readingMinutes: 4,
        tags: ['Tarian', 'Seni Pertunjukan', 'Musik Pengiring'],
        content: [
          {
            type: 'paragraph',
            text: 'Seni tari tradisional Muna memiliki fungsi sosial yang erat dalam penyambutan tamu, perayaan masyarakat, dan upacara adat. Setiap tarian memiliki struktur gerak, iringan musik tradisional, dan tata busana yang khas.',
          },
          {
            type: 'paragraph',
            text: 'WUNA saat ini membuka kontribusi dokumentasi video, urutan gerak, serta wawancara langsung dari sanggar dan penari senior di Pulau Muna guna melengkapi setiap entri tarian tanpa mencampurkannya dengan repertoar tarian daerah lain di Sulawesi Tenggara.',
          },
        ],
      },
      {
        slug: 'musik-tradisional-dan-lagu-daerah',
        moduleKey: 'musik',
        subcategory: 'Musik & Instrumen',
        title: 'Tradisi Musik Vokal dan Instrumen Muna',
        titleEn: 'Vocal Music and Traditional Instruments of Muna',
        titleMuna: 'Rambi bhake Kantola',
        summary:
          'Eksplorasi dokumentasi tradisi musik pengiring, nyanyian bersahut, dan alat musik tradisional yang menunggu pengayaan rekaman audio penutur asli.',
        imageUrl: IMAGES.artifact,
        mediaRights: 'Dokumentasi Editorial WUNA',
        authorName: 'Tim Audio & Etnomusikologi WUNA',
        verificationStatus: 'oral_tradition',
        status: 'published',
        readingMinutes: 4,
        tags: ['Musik', 'Kantola', 'Alat Musik', 'Audio'],
        content: [
          {
            type: 'paragraph',
            text: 'Kehidupan seni bunyi di Muna memadukan tradisi sastra lisan yang dilagukan (seperti kantola dalam konteks berbalas pantun/ungkapan tradisional) dengan ansambel tabuh pengiring kegiatan adat dan hiburan masyarakat.',
          },
          {
            type: 'paragraph',
            text: 'Untuk menjaga keaslian nada dan dialek lirik, halaman ini memprioritaskan unggahan rekaman lapangan langsung dengan persetujuan seniman serta keterangan daerah asal perekaman.',
          },
        ],
      },
      {
        slug: 'danau-napabale-destinasi-karst',
        moduleKey: 'wisata',
        subcategory: 'Danau & Laguna',
        title: 'Danau Napabale: Laguna Air Asin di Balik Tebing Kapur',
        titleEn: 'Napabale Lake: Saltwater Lagoon Behind Limestone Cliffs',
        titleMuna: 'Napabale',
        summary:
          'Panduan wisata budaya dan alam menuju Danau Napabale di Kecamatan Lohia yang terhubung dengan laut lepas melalui terowongan alam.',
        imageUrl: IMAGES.lagoon,
        mediaRights: 'Dokumentasi Editorial WUNA — Ilustrasi Laguna Karst',
        authorName: 'Tim Wisata Budaya WUNA',
        verificationStatus: 'verified_document',
        status: 'published',
        readingMinutes: 3,
        tags: ['Wisata', 'Danau Napabale', 'Lohia', 'Ekowisata'],
        content: [
          {
            type: 'paragraph',
            text: 'Danau Napabale terletak di Kecamatan Lohia, Pulau Muna. Danau air asin ini dikelilingi tebing batu kapur hijau dan terhubung ke perairan Teluk/Selat melalui sebuah terowongan alami yang dapat dilalui perahu kecil ketika air surut.',
          },
          {
            type: 'paragraph',
            text: 'Wisatawan dapat menikmati pemandangan tebing karst, menyewa perahu warga lokal, serta mengombinasikan perjalanan dengan kunjungan ke situs sejarah Liang Kabori dan Pantai Meleura yang berada tidak terlalu jauh.',
          },
        ],
      },
      {
        slug: 'bahasa-muna-struktur-dan-dialek',
        moduleKey: 'bahasa',
        subcategory: 'Tata Bahasa & Dialek',
        title: 'Mengenal Bahasa Muna dan Variasi Dialeknya',
        titleEn: 'Introduction to the Muna Language and Its Dialects',
        titleMuna: 'Wamba Wuna',
        summary:
          'Rangkuman akademik mengenai kedudukan Bahasa Muna (Wamba Wuna) dalam rumpun Austronesia berdasarkan dokumentasi linguistik.',
        imageUrl: IMAGES.cave,
        mediaRights: 'Dokumentasi Editorial WUNA',
        authorName: 'Tim Bahasa WUNA',
        verificationStatus: 'verified_document',
        status: 'published',
        readingMinutes: 5,
        tags: ['Bahasa Muna', 'Wamba Wuna', 'Linguistik', 'Dialek'],
        content: [
          {
            type: 'paragraph',
            text: 'Bahasa Muna (Wamba Wuna) termasuk dalam rumpun bahasa Austronesia, kelompok Sulawesi Tenggara bagian selatan. Salah satu rujukan tata bahasa paling komprehensif dalam literatur akademik internasional adalah karya linguis René van den Berg, A Grammar of the Muna Language (1989).',
          },
          {
            type: 'paragraph',
            text: 'Seperti bahasa daerah lain di Indonesia, Bahasa Muna memiliki variasi dialek antarwilayah penutur. Oleh sebab itu, kamus digital WUNA selalu menyertakan kolom wilayah dialek, pelafalan, dan status verifikasi penutur asli.',
          },
        ],
      },
      {
        slug: 'adat-tata-krama-masyarakat-muna',
        moduleKey: 'adat',
        subcategory: 'Nilai Sosial & Etika',
        title: 'Nilai Sosial, Etika, dan Dokumentasi Adat Istiadat',
        titleEn: 'Social Values, Etiquette, and Customary Documentation',
        titleMuna: 'Adati bhake Kafaomu',
        summary:
          'Catatan etis pendokumentasian upacara keluarga, tata krama pergaulan, serta perlindungan pengetahuan adat yang bersifat terbatas atau sakral.',
        imageUrl: IMAGES.artifact,
        mediaRights: 'Dokumentasi Editorial WUNA',
        authorName: 'Tim Adat & Etika Arsip WUNA',
        verificationStatus: 'academic_interpretation',
        status: 'published',
        readingMinutes: 4,
        tags: ['Adat Istiadat', 'Etika', 'Nilai Sosial'],
        content: [
          {
            type: 'paragraph',
            text: 'Pendokumentasian adat pernikahan, tradisi kelahiran, upacara masyarakat, dan tata krama di Muna membutuhkan sensitivitas budaya. Tidak semua pengetahuan adat layak dipublikasikan secara bebas kepada publik tanpa persetujuan pemangku adat.',
          },
          {
            type: 'paragraph',
            text: 'Dalam WUNA Studio CMS, editor dapat mengaktifkan penanda akses terbatas untuk dokumen yang sifatnya sakral atau memerlukan izin keluarga/komunitas sebelum dibaca secara luas.',
          },
        ],
      },
      {
        slug: 'cerita-rakyat-dan-sastra-lisan',
        moduleKey: 'sastra',
        subcategory: 'Tradisi Lisan',
        title: 'Cerita Rakyat, Peribahasa, dan Penanda Fakta vs Legenda',
        titleEn: 'Folklore, Proverbs, and Fact vs Legend Attribution',
        titleMuna: 'Kalambe bhake Tutur Lisan',
        summary:
          'Kerangka dokumentasi sastra lisan Muna yang menjaga kelestarian legenda dan ungkapan tradisional sembari memberi batas tegas dengan historiografi.',
        imageUrl: IMAGES.cave,
        mediaRights: 'Dokumentasi Editorial WUNA',
        authorName: 'Tim Sastra Lisan WUNA',
        verificationStatus: 'oral_tradition',
        status: 'published',
        readingMinutes: 4,
        tags: ['Cerita Rakyat', 'Sastra Lisan', 'Peribahasa'],
        content: [
          {
            type: 'paragraph',
            text: 'Sastra lisan Muna menyimpan nilai moral, ingatan ekologis, dan humor masyarakat. Setiap cerita rakyat atau legenda dapat memiliki beberapa versi penceritaan tergantung desa asal dan narasumbernya.',
          },
          {
            type: 'paragraph',
            text: 'WUNA mewajibkan setiap unggahan cerita rakyat menyertakan nama narasumber (jika diizinkan), lokasi pencatatan, serta label Tradisi Lisan agar pembaca mudah membedakannya dari bukti sejarah dokumenter.',
          },
        ],
      },
      {
        slug: 'tokoh-dan-standar-genealogi',
        moduleKey: 'tokoh',
        subcategory: 'Standar Dokumentasi',
        title: 'Tokoh Budaya, Peneliti, dan Kebijakan Verifikasi Genealogi',
        titleEn: 'Cultural Figures, Researchers, and Genealogy Policy',
        titleMuna: 'Tokoh Wuna',
        summary:
          'Panduan pencatatan tokoh sejarah, budayawan, seniman, serta peneliti bahasa Muna agar bebas dari klaim silsilah yang belum terverifikasi.',
        imageUrl: IMAGES.artifact,
        mediaRights: 'Dokumentasi Editorial WUNA',
        authorName: 'Dewan Redaksi WUNA',
        verificationStatus: 'verified_document',
        status: 'published',
        readingMinutes: 3,
        tags: ['Tokoh', 'Genealogi', 'Verifikasi', 'Peneliti'],
        content: [
          {
            type: 'paragraph',
            text: 'Halaman ini menghimpun profil tokoh yang rekam jejaknya didukung publikasi akademik, arsip pemerintah, atau dokumentasi kebudayaan resmi. Salah satu kontributor dokumentasi bahasa Muna yang tercatat secara akademik adalah René van den Berg melalui penelitian tata bahasa Muna (1989).',
          },
          {
            type: 'paragraph',
            text: 'Catatan genealogi keluarga maupun silsilah kerajaan tidak akan diterbitkan sebagai fakta pasti sebelum didukung salinan manuskrip, kajian akademis, atau konfirmasi multi-sumber yang dapat dipertanggungjawabkan.',
          },
        ],
      },
    ])
    .returning();

  const firstArticleId = insertedArticles[0]?.id;
  const caveArticleId = insertedArticles[1]?.id;
  const langArticleId = insertedArticles[8]?.id;

  await db.insert(sources).values([
    {
      articleId: langArticleId,
      title: 'A Grammar of the Muna Language',
      authorOrInstitution: 'René van den Berg (Foris Publications / KITLV)',
      sourceType: 'academic',
      yearPublished: '1989',
      notes: 'Rujukan akademik utama deskripsi tata bahasa dan fonologi Bahasa Muna.',
    },
    {
      articleId: caveArticleId,
      title: 'Dokumentasi Situs Cagar Budaya Liang Kabori',
      authorOrInstitution: 'Balai Pelestarian Kebudayaan Wilayah XIX',
      sourceType: 'government',
      yearPublished: 'Arsip Terbuka',
      notes: 'Status konservasi gua dan lukisan cadas prasejarah di Kecamatan Lohia, Pulau Muna.',
    },
    {
      articleId: firstArticleId,
      title: 'Catatan Tradisi Lisan dan Observasi Lanskap Karst Muna',
      authorOrInstitution: 'Tim Kurasi & Kontributor WUNA',
      sourceType: 'oral_interview',
      yearPublished: '2026',
      notes: 'Menunggu verifikasi tambahan dari manuskrip lokal dan wawancara resmi tetua adat.',
    },
  ]);

  await db.insert(dictionaryEntries).values([
    {
      munaWord: 'Wuna',
      indonesianTranslation: 'Muna (nama asli wilayah dan masyarakat Muna)',
      englishTranslation: 'Muna (indigenous name of Muna Island and people)',
      pronunciation: '/wu.na/',
      dialectRegion: 'Umum',
      partOfSpeech: 'Nomina',
      exampleMuna: 'Wite Wuna',
      exampleId: 'Tanah Muna',
      verificationStatus: 'verified_document',
      sourceNote: 'Dokumentasi umum dan literatur linguistik Muna',
      status: 'approved',
    },
    {
      munaWord: 'Wamba',
      indonesianTranslation: 'Bahasa / tuturan / kata',
      englishTranslation: 'Language / speech / word',
      pronunciation: '/wam.ba/',
      dialectRegion: 'Muna Utara / Standar',
      partOfSpeech: 'Nomina',
      exampleMuna: 'Wamba Wuna',
      exampleId: 'Bahasa Muna',
      verificationStatus: 'academic_interpretation',
      sourceNote: 'Perlu audio penutur asli untuk pelafalan dialek',
      status: 'approved',
    },
    {
      munaWord: 'Bheta',
      indonesianTranslation: 'Sarung tenun tradisional Muna',
      englishTranslation: 'Traditional woven sarong',
      pronunciation: '/bʰe.ta/',
      dialectRegion: 'Muna Utara / Standar',
      partOfSpeech: 'Nomina',
      exampleMuna: 'Bheta Wuna',
      exampleId: 'Sarung tenun khas Muna',
      verificationStatus: 'verified_document',
      sourceNote: 'Dokumentasi tekstil dan busana adat Muna',
      status: 'approved',
    },
    {
      munaWord: 'Bhadu',
      indonesianTranslation: 'Baju / atasan tradisional',
      englishTranslation: 'Traditional tunic / shirt',
      pronunciation: '/bʰa.du/',
      dialectRegion: 'Muna Utara / Standar',
      partOfSpeech: 'Nomina',
      exampleMuna: 'Bhadu adat',
      exampleId: 'Baju adat tradisional',
      verificationStatus: 'verified_document',
      sourceNote: 'Dokumentasi busana tradisional Muna',
      status: 'approved',
    },
    {
      munaWord: 'Kampurui',
      indonesianTranslation: 'Ikat kepala tradisional laki-laki Muna',
      englishTranslation: 'Traditional folded men’s headcloth',
      pronunciation: '/kam.pu.ru.i/',
      dialectRegion: 'Umum',
      partOfSpeech: 'Nomina',
      exampleMuna: 'Kampurui Wuna',
      exampleId: 'Ikat kepala khas Muna',
      verificationStatus: 'verified_document',
      sourceNote: 'Dokumentasi busana adat Muna',
      status: 'approved',
    },
    {
      munaWord: 'Kaghati',
      indonesianTranslation: 'Layang-layang tradisional dari daun kolope (gadung)',
      englishTranslation: 'Traditional kite made of kolope leaves',
      pronunciation: '/ka.ɣa.ti/',
      dialectRegion: 'Umum',
      partOfSpeech: 'Nomina',
      exampleMuna: 'Kaghati kolope',
      exampleId: 'Layang-layang daun kolope',
      verificationStatus: 'verified_document',
      sourceNote: 'Dokumentasi warisan budaya takbenda Muna',
      status: 'approved',
    },
    {
      munaWord: 'Liang',
      indonesianTranslation: 'Gua / ceruk batu kapur',
      englishTranslation: 'Cave / limestone shelter',
      pronunciation: '/li.aŋ/',
      dialectRegion: 'Umum',
      partOfSpeech: 'Nomina',
      exampleMuna: 'Liang Kabori',
      exampleId: 'Gua Kabori (situs seni cadas)',
      verificationStatus: 'verified_document',
      sourceNote: 'Toponimi cagar budaya Kecamatan Lohia',
      status: 'approved',
    },
    {
      munaWord: 'Kabuto',
      indonesianTranslation: 'Pangan pokok dari ubi kayu yang dikeringkan lalu dikukus',
      englishTranslation: 'Traditional dried and steamed cassava staple',
      pronunciation: '/ka.bu.to/',
      dialectRegion: 'Umum',
      partOfSpeech: 'Nomina',
      exampleMuna: 'Kabuto bhake ikan bakar',
      exampleId: 'Kabuto dengan ikan bakar',
      verificationStatus: 'verified_document',
      sourceNote: 'Dokumentasi kuliner tradisional Muna',
      status: 'approved',
    },
    {
      munaWord: 'Kambuse',
      indonesianTranslation: 'Olahan jagung rebus tradisional Muna',
      englishTranslation: 'Traditional boiled maize staple dish',
      pronunciation: '/kam.bu.se/',
      dialectRegion: 'Umum',
      partOfSpeech: 'Nomina',
      exampleMuna: 'Kambuse hangat',
      exampleId: 'Kambuse hangat',
      verificationStatus: 'verified_document',
      sourceNote: 'Dokumentasi kuliner tradisional Muna',
      status: 'approved',
    },
    {
      munaWord: 'Wite',
      indonesianTranslation: 'Tanah / pulau / wilayah',
      englishTranslation: 'Land / island / territory',
      pronunciation: '/wi.te/',
      dialectRegion: 'Muna Utara / Standar',
      partOfSpeech: 'Nomina',
      exampleMuna: 'Wite Wuna',
      exampleId: 'Tanah / Pulau Muna',
      verificationStatus: 'academic_interpretation',
      sourceNote: 'Menunggu konfirmasi rekaman audio penutur asli',
      status: 'approved',
    },
    {
      munaWord: 'Bhake',
      indonesianTranslation: 'Dengan / dan',
      englishTranslation: 'With / and',
      pronunciation: '/bʰa.ke/',
      dialectRegion: 'Muna Utara / Standar',
      partOfSpeech: 'Konjungsi',
      exampleMuna: 'Bheta bhake bhadu',
      exampleId: 'Sarung dan baju tradisional',
      verificationStatus: 'unverified',
      sourceNote: 'Draf awal komunitas — perlu verifikasi penutur asli Muna',
      status: 'approved',
    },
  ]);

  await db.insert(locations).values([
    {
      name: 'Raha (Pusat Kabupaten Muna)',
      category: 'desa_adat',
      district: 'Batalaiworu / Katobu',
      description: 'Kota pelabuhan utama di pesisir timur Pulau Muna dan pusat aktivitas administrasi, pasar tradisional, serta akses menuju destinasi sejarah dan wisata.',
      latitude: -4.8415,
      longitude: 122.7245,
      imageUrl: IMAGES.coast,
      facilities: 'Pelabuhan Nusantara, penginapan, pasar lokal, transportasi darat.',
      accessInfo: 'Dapat diakses melalui kapal cepat dari Kendari atau penerbangan ke Bandara Sugimanuru.',
      sourceNote: 'Koordinat geografis referensi pusat kota Raha.',
      verificationStatus: 'verified_document',
    },
    {
      name: 'Gua Liang Kabori',
      category: 'situs_sejarah',
      district: 'Kecamatan Lohia',
      description: 'Situs cagar budaya berupa gua batu kapur dengan lukisan cadas prasejarah berwarna merah kecokelatan yang menjadi rujukan penelitian arkeologi.',
      latitude: -4.9167,
      longitude: 122.6833,
      imageUrl: IMAGES.cave,
      facilities: 'Area parkir, papan informasi konservasi, akses pemandu lokal.',
      accessInfo: 'Sekitar 25–35 menit berkendara ke arah selatan dari pusat Kota Raha.',
      sourceNote: 'Situs arkeologi Kecamatan Lohia — koordinat pendekatan kawasan.',
      verificationStatus: 'verified_document',
    },
    {
      name: 'Danau Napabale',
      category: 'wisata',
      district: 'Kecamatan Lohia',
      description: 'Laguna air asin alami di balik perbukitan karst hijau yang terhubung ke laut lepas melalui terowongan alam saat pasang surut.',
      latitude: -4.9228,
      longitude: 122.7611,
      imageUrl: IMAGES.lagoon,
      facilities: 'Gazebo wisata, sewa perahu tradisional, warung warga.',
      accessInfo: 'Sekitar 15 km dari Kota Raha melalui jalur darat beraspal.',
      sourceNote: 'Destinasi wisata alam resmi Kabupaten Muna.',
      verificationStatus: 'verified_document',
    },
    {
      name: 'Pantai Meleura',
      category: 'wisata',
      district: 'Kecamatan Lohia',
      description: 'Pesisir berpasir putih dengan gugusan batu karang hijau di perairan tenang yang sering dikunjungi wisatawan keluarga.',
      latitude: -4.9482,
      longitude: 122.7715,
      imageUrl: IMAGES.coast,
      facilities: 'Area istirahat, pondok tepi pantai, kuliner pesisir.',
      accessInfo: 'Berada searah dengan rute wisata menuju Danau Napabale.',
      sourceNote: 'Destinasi pesisir Kecamatan Lohia.',
      verificationStatus: 'verified_document',
    },
    {
      name: 'Kawasan Sejarah Kotano Wuna',
      category: 'situs_sejarah',
      district: 'Kecamatan Tongkuno',
      description: 'Kawasan historis yang dalam tradisi setempat dikenal sebagai salah satu pusat permukiman tua dan situs peninggalan masa Kerajaan Wuna.',
      latitude: -4.9833,
      longitude: 122.6333,
      imageUrl: IMAGES.cave,
      facilities: 'Akses jalan lokal; disarankan berkunjung bersama pemandu masyarakat setempat.',
      accessInfo: 'Sekitar 1 jam perjalanan darat ke arah barat daya dari Kota Raha.',
      sourceNote: 'Koordinat pendekatan kawasan — rincian situs dalam verifikasi lapangan.',
      verificationStatus: 'oral_tradition',
    },
    {
      name: 'Pantai Walengkabola',
      category: 'wisata',
      district: 'Kecamatan Tongkuno',
      description: 'Pantai panjang di pesisir selatan dengan nuansa desa nelayan dan pemandangan laut biru terbuka.',
      latitude: -5.0528,
      longitude: 122.5819,
      imageUrl: IMAGES.coast,
      facilities: 'Pondok tepi laut, warung ikan bakar lokal.',
      accessInfo: 'Jalur darat selatan Pulau Muna menuju Kecamatan Tongkuno.',
      sourceNote: 'Destinasi wisata pesisir Kabupaten Muna.',
      verificationStatus: 'verified_document',
    },
    {
      name: 'Sentra Penutur Dialek Muna Barat & Tiworo',
      category: 'bahasa_dialek',
      district: 'Kabupaten Muna Barat',
      description: 'Wilayah sebaran variasi dialek Bahasa Muna di pesisir barat dengan kedekatan sejarah maritim kawasan Selat Tiworo.',
      latitude: -4.8256,
      longitude: 122.4355,
      imageUrl: IMAGES.tenun,
      facilities: 'Akses jalan provinsi dan pelabuhan lokal.',
      accessInfo: 'Jalur lintas barat dari Raha menuju wilayah Tiworo/Muna Barat.',
      sourceNote: 'Peta sebaran dialek konseptual — perlu survei audio penutur asli.',
      verificationStatus: 'academic_interpretation',
    },
  ]);

  await db.insert(museumArtifacts).values([
    {
      accessionNumber: 'WUNA.MUS.001',
      title: 'Kampurui Tenun Hijau-Emas (Rekonstruksi 3D)',
      category: 'Busana Adat',
      period: 'Tradisi Berkelanjutan',
      material: 'Katun tenun tangan & benang warna emas',
      dimensions: 'Lilitan lipat ± 28 × 24 × 22 cm',
      originLocation: 'Pulau Muna, Sulawesi Tenggara',
      description: 'Model 3D konseptual dari ikat kepala lipat laki-laki (kampurui) yang digunakan dalam konteks acara adat masyarakat Muna. Model ditampilkan sebagai alat edukasi struktur bentuk lipatan.',
      provenance: 'Rekonstruksi visual WUNA berbasis dokumentasi umum busana tradisional.',
      rightsInfo: 'Koleksi Digital Edukatif WUNA — Hak cipta motif milik perajin lokal.',
      imageUrl: IMAGES.artifact,
      modelType: 'woven_headdress',
      verificationStatus: 'academic_interpretation',
    },
    {
      accessionNumber: 'WUNA.MUS.002',
      title: 'Bejana Kuningan Tradisional (Ilustrasi 3D)',
      category: 'Benda Logam & Perlengkapan Adat',
      period: 'Estimasi Tradisi Klasik — Perlu Penelusuran',
      material: 'Kuningan patina / logam tuang',
      dimensions: 'Tinggi ± 22 cm · Diameter ± 14 cm',
      originLocation: 'Koleksi Studi Arsip Nusantara',
      description: 'Representasi 3D wadah tuang berbahan kuningan tua yang sering ditemukan dalam konteks penyambutan tamu atau perlengkapan upacara. Rincian asal bengkel logam memerlukan verifikasi kurator museum.',
      provenance: 'Studi perbandingan artefak logam pesisir Sulawesi Tenggara.',
      rightsInfo: 'Aset 3D Prosedural WUNA — Bebas untuk pembelajaran non-komersial.',
      imageUrl: IMAGES.artifact,
      modelType: 'brass_vessel',
      verificationStatus: 'unverified',
    },
    {
      accessionNumber: 'WUNA.MUS.003',
      title: 'Gendang Kayu Tradisional (Studi Instrumen 3D)',
      category: 'Alat Musik',
      period: 'Tradisi Berkelanjutan',
      material: 'Kayu keras lokal, kulit, dan tali pengencang rotan',
      dimensions: 'Panjang ± 54 cm · Diameter kepala ± 24 cm',
      originLocation: 'Pulau Muna, Sulawesi Tenggara',
      description: 'Model edukatif instrumen perkusi kayu bermembran yang menggambarkan prinsip pengencangan kulit menggunakan simpul tali tradisional pada kesenian tabuh lokal.',
      provenance: 'Referensi organologi musik tradisional Sulawesi Tenggara.',
      rightsInfo: 'Aset 3D Prosedural WUNA — Dokumentasi Edukasi.',
      imageUrl: IMAGES.tenun,
      modelType: 'wooden_drum',
      verificationStatus: 'academic_interpretation',
    },
    {
      accessionNumber: 'WUNA.MUS.004',
      title: 'Fragmen Batu Karst Seni Cadas (Studi 3D)',
      category: 'Arkeologi & Cagar Budaya',
      period: 'Prasejarah (Kajian Arkeologi)',
      material: 'Batu kapur (karst) dengan pigmen oker merah',
      dimensions: 'Panel studi ± 65 × 48 cm',
      originLocation: 'Kawasan Gua Karst Pulau Muna',
      description: 'Visualisasi panel batu kapur bertekstur yang terinspirasi oleh pelestarian situs seni cadas Liang Kabori. Tidak dimaksudkan menggantikan pemindaian fotogrametri resmi cagar budaya.',
      provenance: 'Rekonstruksi artistik-edukatif untuk menumbuhkan kesadaran konservasi gua.',
      rightsInfo: 'Aset 3D Prosedural WUNA — Edukasi Konservasi.',
      imageUrl: IMAGES.cave,
      modelType: 'stone_tablet',
      verificationStatus: 'academic_interpretation',
    },
  ]);

  await db.insert(archiveCapsules).values([
    {
      title: 'Pesisir dan Perahu Kayu Tradisional Muna',
      eraLabel: 'Dokumentasi Lanskap',
      yearRange: 'Perbandingan Visual',
      category: 'Kehidupan Maritim',
      description: 'Kapsul waktu yang mengajak masyarakat mengirimkan foto-foto lama pelabuhan Raha, perahu kayu nelayan, serta dermaga desa guna dibandingkan dengan potret masa kini.',
      ownerOrSource: 'Arsip Terbuka WUNA (Menunggu Foto Warga)',
      rightsPermission: 'Lisensi Dokumentasi Komunitas dengan Atribusi Pemilik',
      imageUrl: IMAGES.coast,
      compareImageUrl: IMAGES.lagoon,
      compareLabelBefore: 'Nuansa Sepia Arsip',
      compareLabelAfter: 'Dokumentasi Warna Kini',
      verificationStatus: 'oral_tradition',
    },
    {
      title: 'Ragam Motif Tenun Rumah Tangga',
      eraLabel: 'Warisan Keterampilan',
      yearRange: 'Lintas Generasi',
      category: 'Tekstil & Kerajinan',
      description: 'Arsip pola tenun tangan keluarga yang menjadi catatan penting bagi generasi muda penenun agar nama motif, alat tenun, dan proses pewarnaan tidak hilang.',
      ownerOrSource: 'Kurasi WUNA — Terbuka untuk Kontribusi Penenun',
      rightsPermission: 'Hak Cipta Motif Tetap pada Penenun Asli',
      imageUrl: IMAGES.tenun,
      compareImageUrl: IMAGES.artifact,
      compareLabelBefore: 'Detail Serat Tenun',
      compareLabelAfter: 'Konteks Busana Adat',
      verificationStatus: 'academic_interpretation',
    },
    {
      title: 'Pintu Gua Karst dan Ekologi Hutan',
      eraLabel: 'Arsip Alam & Arkeologi',
      yearRange: 'Konservasi Berkelanjutan',
      category: 'Cagar Budaya',
      description: 'Catatan visual mengenai kondisi vegetasi dan dinding batu kapur di sekitar gua-gua bersejarah Pulau Muna untuk memantau upaya pelestarian jangka panjang.',
      ownerOrSource: 'Tim Dokumentasi WUNA',
      rightsPermission: 'Dokumentasi Edukasi Publik',
      imageUrl: IMAGES.cave,
      compareImageUrl: IMAGES.lagoon,
      compareLabelBefore: 'Bagian Dalam Gua',
      compareLabelAfter: 'Ekosistem Karst Luar',
      verificationStatus: 'verified_document',
    },
  ]);

  await db.insert(learningLessons).values([
    {
      moduleKey: 'sejarah',
      title: 'Mengenal Wuna & Etika Verifikasi Sejarah',
      level: 'Dasar',
      durationMinutes: 6,
      summary: 'Pahami asal sebutan Wuna dan cara membedakan fakta sejarah dokumenter dengan tradisi lisan.',
      content:
        'Wuna merupakan sebutan tradisional untuk Pulau Muna dan identitas masyarakatnya di Sulawesi Tenggara. Saat mempelajari sejarah daerah, sangat penting memisahkan antara dokumen primer (arsip, prasasti, laporan arkeologi), interpretasi akademik, dan tradisi lisan. Di ekosistem WUNA, setiap klaim sejarah yang belum memiliki bukti silang selalu diberi penanda status verifikasi agar generasi mendatang tidak menerima informasi yang keliru.',
      quizQuestion: 'Mengapa situs WUNA memisahkan label "Tradisi Lisan" dari "Dokumen Terverifikasi"?',
      quizOptions: [
        'Karena tradisi lisan tidak penting untuk budaya',
        'Agar pembaca memahami perbedaan antara bukti primer dan tuturan turun-temurun',
        'Supaya cerita rakyat dapat dihapus dari arsip',
        'Untuk menyamakan sejarah Muna dengan daerah tetangga',
      ],
      quizAnswerIndex: 1,
      quizExplanation:
        'Tradisi lisan tetap berharga sebagai kekayaan budaya, namun harus dibedakan secara metodologis dari dokumen sejarah primer agar keakuratan informasi tetap terjaga.',
      orderIndex: 1,
    },
    {
      moduleKey: 'bahasa',
      title: 'Kosakata Dasar Bahasa Muna (Wamba Wuna)',
      level: 'Dasar',
      durationMinutes: 8,
      summary: 'Kenali istilah inti seperti Wuna, wamba, bheta, bhadu, kampurui, dan kaghati.',
      content:
        'Bahasa Muna (Wamba Wuna) adalah bahasa daerah Austronesia yang telah didokumentasikan secara akademik antara lain oleh René van den Berg (1989). Beberapa kosakata dasar yang erat dengan identitas budaya sehari-hari meliputi: bheta (sarung tenun), bhadu (baju tradisional), kampurui (ikat kepala laki-laki), liang (gua), dan kaghati (layang-layang daun kolope).',
      quizQuestion: 'Apa arti dari istilah "kaghati" dalam tradisi masyarakat Muna?',
      quizOptions: [
        'Ikat kepala tradisional laki-laki',
        'Gua karst tempat seni cadas',
        'Layang-layang tradisional dari daun kolope',
        'Olahan ubi kayu yang dikeringkan',
      ],
      quizAnswerIndex: 2,
      quizExplanation:
        'Kaghati adalah layang-layang tradisional masyarakat Muna yang dirangkai dari daun kolope (gadung), bilah bambu, dan serat nanas hutan.',
      orderIndex: 2,
    },
    {
      moduleKey: 'kuliner',
      title: 'Pangan Pokok Tanah Karst: Kabuto & Kambuse',
      level: 'Dasar',
      durationMinutes: 5,
      summary: 'Pelajari keterkaitan geografi batu kapur Pulau Muna dengan makanan tradisionalnya.',
      content:
        'Bentang karst Pulau Muna yang relatif kering membentuk kearifan pangan masyarakat berbasis ubi kayu dan jagung. Kabuto diolah dari ubi kayu yang dikeringkan di bawah matahari lalu dikukus dan disantap bersama kelapa parut serta ikan. Sementara kambuse adalah olahan jagung kering yang direbus hingga lunak sebagai hidangan pokok pendamping sayur dan lauk laut.',
      quizQuestion: 'Bahan utama untuk membuat makanan tradisional kabuto adalah...',
      quizOptions: ['Beras ketan hitam', 'Ubi kayu yang dikeringkan', 'Tepung sagu basah', 'Kacang hijau'],
      quizAnswerIndex: 1,
      quizExplanation:
        'Kabuto dibuat dari ubi kayu (singkong) yang dikeringkan terlebih dahulu sebelum dibersihkan dan dikukus hingga empuk.',
      orderIndex: 3,
    },
    {
      moduleKey: 'wisata',
      title: 'Konservasi Situs Liang Kabori & Wisata Napabale',
      level: 'Menengah',
      durationMinutes: 7,
      summary: 'Cara berwisata secara bertanggung jawab di situs cagar budaya dan laguna karst.',
      content:
        'Kecamatan Lohia di Pulau Muna memiliki dua ikon penting: Gua Liang Kabori dengan lukisan cadas prasejarah dan Danau Napabale yang terhubung ke laut lewat terowongan alami. Mengunjungi situs cagar budaya mengharuskan kita tidak menyentuh dinding bergambar, menjaga kebersihan, dan menghormati panduan masyarakat serta lembaga pelestarian kebudayaan.',
      quizQuestion: 'Tindakan paling tepat saat mengunjungi dinding bergambar di Gua Liang Kabori adalah...',
      quizOptions: [
        'Menyentuh pigmen gambar agar terasa teksturnya',
        'Menggunakan lampu kilat keras tepat di permukaan',
        'Mengamati dari jarak aman tanpa menyentuh atau mencoret dinding',
        'Mengambil serpihan batu kapur sebagai kenang-kenangan',
      ],
      quizAnswerIndex: 2,
      quizExplanation:
        'Pigmen seni cadas sangat rentan terhadap minyak kulit tangan, kelembapan, dan kerusakan fisik sehingga wajib dijaga dari jarak aman.',
      orderIndex: 4,
    },
    {
      moduleKey: 'pakaian',
      title: 'Mengenal Unsur Busana Adat: Bhadu, Bheta, Kampurui',
      level: 'Menengah',
      durationMinutes: 6,
      summary: 'Identifikasi fungsi setiap bagian pakaian adat Muna serta hak perajin lokal.',
      content:
        'Busana tradisional Muna menyatukan unsur estetika dan etika sosial. Bheta merupakan sarung tenun tradisional, bhadu adalah baju atau atasan, sedangkan kampurui adalah penutup kepala lipat laki-laki. Karena motif tenun merupakan karya intelektual komunitas perajin, setiap dokumentasi digital wajib mencantumkan atribusi yang layak.',
      quizQuestion: 'Istilah tradisional untuk ikat kepala lipat laki-laki Muna adalah...',
      quizOptions: ['Bheta', 'Kampurui', 'Kambuse', 'Wamba'],
      quizAnswerIndex: 1,
      quizExplanation:
        'Kampurui adalah kain penutup kepala lipat tradisional yang dikenakan laki-laki dalam acara adat masyarakat Muna.',
      orderIndex: 5,
    },
  ]);

  console.log('WUNA initial seed complete.');
}
