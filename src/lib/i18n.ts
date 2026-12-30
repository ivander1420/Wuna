export type LangCode = 'id' | 'en' | 'muna';

export interface UiCopy {
  navHome: string;
  navExplore: string;
  navMuseum: string;
  navMusic: string;
  navSocial: string;
  navAcademy: string;
  navAi: string;
  navProfile: string;
  navDictionary: string;
  navAtlas: string;
  navChat: string;
  navCapsules: string;
  navPassport: string;
  navContribute: string;
  navWorld: string;
  signIn: string;
  signOut: string;
  studio: string;
  menuTitle: string;

  // Home
  homeTagline: string;
  homeRecTitle: string;
  homeSeeAll: string;
  homeTopicsTitle: string;
  homePickLabel: string;
  homeReadMore: string;
  homeOpenReader: string;
  homeReadCount: string;
  homeLiked: string;
  homeModulesTitle: string;
  homeModulesDesc: string;
  homeSpacesTitle: string;
  filterAll: string;

  // Stats
  statArticles: string;
  statDictionary: string;
  statLocations: string;
  statArtifacts: string;
  statLessons: string;

  // AI
  aiSubtitle: string;
  aiPlaceholder: string;

  // Music
  musicTitle: string;
  musicSubtitle: string;

  // Games Hub
  gamesTitle: string;
  gamesSubtitle: string;

  // Profile & Settings
  profileTitle: string;
  profileSubtitle: string;
  langCardTitle: string;
  langCardHint: string;
  themeLabel: string;
  themeLight: string;
  themeDark: string;
  motionLabel: string;
  motionDynamic: string;
  motionReduced: string;
  changeBtn: string;
  aboutTitle: string;
  aboutDesc: string;
  aboutDeveloperLabel: string;
  aboutVersionLabel: string;
  aboutSourceNote: string;
  saveProfile: string;
  saving: string;
  notificationsTitle: string;
  noNotifications: string;
  markRead: string;

  // Footer
  footerTagline: string;
  footerDevCredit: string;
}

export const LANG_OPTIONS: Array<{code: LangCode; short: string; label: string; desc: string}> = [
  {code: 'id', short: 'ID', label: 'Bahasa Indonesia', desc: 'Tampilan penuh Bahasa Indonesia'},
  {code: 'en', short: 'EN', label: 'English', desc: 'Full English interface'},
  {code: 'muna', short: 'Wuna', label: 'Wamba Wuna', desc: 'Nuansa kosakata Muna + Indonesia'},
];

export const UI_COPY: Record<LangCode, UiCopy> = {
  id: {
    navHome: 'Beranda',
    navExplore: 'Arsip',
    navMuseum: 'Museum',
    navMusic: 'Musik',
    navSocial: 'Sosial',
    navAcademy: 'Gim & Dongeng',
    navAi: 'WUNA AI',
    navProfile: 'Profil',
    navDictionary: 'Kamus Muna',
    navAtlas: 'Atlas Muna',
    navChat: 'Pesan',
    navCapsules: 'Time Capsule',
    navPassport: 'Passport',
    navContribute: 'Kontribusi',
    navWorld: 'WUNA World',
    signIn: 'Masuk',
    signOut: 'Keluar',
    studio: 'WUNA Studio',
    menuTitle: 'Menu WUNA',

    homeTagline: 'Cerita, musik, gim & warisan budaya Muna',
    homeRecTitle: 'Rekomendasi Budaya',
    homeSeeAll: 'Lihat semua',
    homeTopicsTitle: 'Jelajah Topik Populer',
    homePickLabel: 'Pilihan WUNA',
    homeReadMore: 'baca selengkapnya',
    homeOpenReader: 'Buka Reader',
    homeReadCount: 'Dibaca',
    homeLiked: 'Disukai',
    homeModulesTitle: '12 Modul Budaya Muna',
    homeModulesDesc: 'Pilih topik untuk menjelajahi arsip sejarah, seni, bahasa, dan tradisi.',
    homeSpacesTitle: 'Ruang Musik, Gim & Interaktif',
    filterAll: 'Semua',

    statArticles: 'Artikel Budaya',
    statDictionary: 'Entri Kamus',
    statLocations: 'Lokasi Atlas',
    statArtifacts: 'Artefak 3D',
    statLessons: 'Kelas & Gim',

    aiSubtitle: 'Teman ngobrol santai & pemandu budaya Muna',
    aiPlaceholder: 'Ngobrol santai atau tanya budaya Muna...',

    musicTitle: 'Musik Muna',
    musicSubtitle: 'Putar lagu daerah, gambus, dan syair Kabhanti Wuna langsung melalui YouTube Music.',

    gamesTitle: 'Arena Dongeng & Gim WUNA',
    gamesSubtitle: 'Mainkan 6 gim interaktif seru, simak dongeng misteri bersuara, dan selesaikan kelas budaya.',

    profileTitle: 'Profil & Pengaturan',
    profileSubtitle: 'Atur bahasa, tampilan, animasi, privasi akun, dan informasi aplikasi di satu tempat.',
    langCardTitle: 'Pengaturan Bahasa',
    langCardHint: 'Mengubah bahasa navigasi, tombol, obrolan AI, dan label di seluruh aplikasi.',
    themeLabel: 'Mode Tampilan',
    themeLight: 'Mode Terang',
    themeDark: 'Mode Gelap',
    motionLabel: 'Gaya Animasi',
    motionDynamic: 'Dinamis',
    motionReduced: 'Ringan',
    changeBtn: 'Ubah',
    aboutTitle: 'Tentang Aplikasi',
    aboutDesc:
      'WUNA adalah ekosistem digital pelestarian budaya Pulau Muna, Sulawesi Tenggara—menyatukan arsip sejarah, kamus bahasa Wamba Wuna, museum 3D, musik daerah, komunitas, WUNA AI, serta permainan edukatif interaktif.',
    aboutDeveloperLabel: 'Pengembang / Developer',
    aboutVersionLabel: 'Versi Aplikasi',
    aboutSourceNote: 'Seluruh dokumentasi budaya memisahkan fakta sejarah dari tradisi lisan dan menjaga privasi akun tanpa menyimpan kata sandi.',
    saveProfile: 'Simpan Profil',
    saving: 'Menyimpan...',
    notificationsTitle: 'Notifikasi',
    noNotifications: 'Belum ada notifikasi baru.',
    markRead: 'Tandai dibaca',

    footerTagline: 'Muna Digital Cultural Heritage',
    footerDevCredit: 'Developed by Ivander',
  },
  en: {
    navHome: 'Home',
    navExplore: 'Archive',
    navMuseum: 'Museum',
    navMusic: 'Music',
    navSocial: 'Social',
    navAcademy: 'Games & Stories',
    navAi: 'WUNA AI',
    navProfile: 'Profile',
    navDictionary: 'Dictionary',
    navAtlas: 'Muna Atlas',
    navChat: 'Messages',
    navCapsules: 'Time Capsule',
    navPassport: 'Passport',
    navContribute: 'Contribute',
    navWorld: 'WUNA World',
    signIn: 'Sign In',
    signOut: 'Sign Out',
    studio: 'WUNA Studio',
    menuTitle: 'WUNA Menu',

    homeTagline: 'Stories, music, games & Muna cultural heritage',
    homeRecTitle: 'Featured Culture',
    homeSeeAll: 'See all',
    homeTopicsTitle: 'Popular Topics',
    homePickLabel: 'WUNA Pick',
    homeReadMore: 'read more',
    homeOpenReader: 'Open Reader',
    homeReadCount: 'Reads',
    homeLiked: 'Likes',
    homeModulesTitle: '12 Muna Cultural Modules',
    homeModulesDesc: 'Pick a topic to explore history, arts, language, cuisine, and traditions.',
    homeSpacesTitle: 'Music, Games & Interactive Spaces',
    filterAll: 'All',

    statArticles: 'Cultural Articles',
    statDictionary: 'Dictionary Words',
    statLocations: 'Atlas Sites',
    statArtifacts: '3D Artifacts',
    statLessons: 'Lessons & Games',

    aiSubtitle: 'Fast friendly chat & Muna culture guide',
    aiPlaceholder: 'Chat casually or ask about Muna culture...',

    musicTitle: 'Muna Music',
    musicSubtitle: 'Stream regional songs, gambus, and traditional Kabhanti Wuna via YouTube Music.',

    gamesTitle: 'WUNA Stories & Game Arena',
    gamesSubtitle: 'Play 6 fun interactive mini-games, listen to narrated folklore, and complete cultural lessons.',

    profileTitle: 'Profile & Settings',
    profileSubtitle: 'Manage language, theme, motion style, account privacy, and app details in one place.',
    langCardTitle: 'Language Settings',
    langCardHint: 'Updates navigation, buttons, AI replies, and labels across the entire app.',
    themeLabel: 'Display Theme',
    themeLight: 'Light Mode',
    themeDark: 'Dark Mode',
    motionLabel: 'Animation Style',
    motionDynamic: 'Dynamic',
    motionReduced: 'Reduced',
    changeBtn: 'Switch',
    aboutTitle: 'About WUNA',
    aboutDesc:
      'WUNA is a digital cultural heritage ecosystem for Muna Island, Southeast Sulawesi—uniting historical archives, the Wamba Wuna dictionary, a 3D museum, regional music, community features, WUNA AI, and interactive games.',
    aboutDeveloperLabel: 'Developer',
    aboutVersionLabel: 'App Version',
    aboutSourceNote: 'All cultural records separate documented history from oral tradition, and accounts use Google Sign-In with no stored passwords.',
    saveProfile: 'Save Profile',
    saving: 'Saving...',
    notificationsTitle: 'Notifications',
    noNotifications: 'No new notifications yet.',
    markRead: 'Mark all read',

    footerTagline: 'Muna Digital Cultural Heritage',
    footerDevCredit: 'Developed by Ivander',
  },
  muna: {
    navHome: 'Wuna',
    navExplore: 'Arsip',
    navMuseum: 'Museum',
    navMusic: 'Kabhanti',
    navSocial: 'Komunitas',
    navAcademy: 'Dongeng & Gim',
    navAi: 'WUNA AI',
    navProfile: 'Profil',
    navDictionary: 'Wamba Wuna',
    navAtlas: 'Peta Wite',
    navChat: 'Pesan',
    navCapsules: 'Time Capsule',
    navPassport: 'Passport',
    navContribute: 'Kontribusi',
    navWorld: 'WUNA World',
    signIn: 'Masuk',
    signOut: 'Keluar',
    studio: 'WUNA Studio',
    menuTitle: 'Menu Wite Wuna',

    homeTagline: 'Kalambe, kabhanti, gim bhake adati Wite Wuna',
    homeRecTitle: 'Pilihan Budaya Wuna',
    homeSeeAll: 'Lihat semua',
    homeTopicsTitle: 'Topik Adati Wuna',
    homePickLabel: 'Sorotan Wuna',
    homeReadMore: 'baca selengkapnya',
    homeOpenReader: 'Buka Reader',
    homeReadCount: 'Dibaca',
    homeLiked: 'Disukai',
    homeModulesTitle: 'Modul Budaya Wite Wuna',
    homeModulesDesc: 'Pilih modul: sejarah, bheta bhake bhadu, kabuto, Liang Kabori, dan wamba Wuna.',
    homeSpacesTitle: 'Musik, Gim bhake Ruang Wuna',
    filterAll: 'Semua',

    statArticles: 'Arsip Wuna',
    statDictionary: 'Wamba Wuna',
    statLocations: 'Peta Wite',
    statArtifacts: 'Artefak 3D',
    statLessons: 'Kelas & Gim',

    aiSubtitle: 'Teman ngobrol cepat bhake pemandu Wite Wuna',
    aiPlaceholder: 'Ngobrol santai atau tanya adati Wuna...',

    musicTitle: 'Kabhanti & Musik Wuna',
    musicSubtitle: 'Dengarkan lagu daerah, gambus, dan syair Kabhanti Wuna lewat YouTube Music.',

    gamesTitle: 'Dongeng bhake Gim Wite Wuna',
    gamesSubtitle: 'Mainkan 6 gim budaya seru, dengarkan kalambe bersuara, dan belajar wamba Wuna.',

    profileTitle: 'Profil bhake Pengaturan',
    profileSubtitle: 'Atur wamba (bahasa), tampilan, animasi, privasi, dan info aplikasi WUNA.',
    langCardTitle: 'Pengaturan Wamba (Bahasa)',
    langCardHint: 'Mengubah label menu, tombol, gaya jawaban AI, dan tampilan seluruh aplikasi.',
    themeLabel: 'Mode Tampilan',
    themeLight: 'Terang',
    themeDark: 'Gelap',
    motionLabel: 'Gaya Animasi',
    motionDynamic: 'Dinamis',
    motionReduced: 'Ringan',
    changeBtn: 'Ubah',
    aboutTitle: 'Tentang WUNA',
    aboutDesc:
      'WUNA adalah rumah digital pelestarian adati, wamba Wuna, kalambe, musik kabhanti, museum 3D, serta permainan edukatif Pulau Muna, Sulawesi Tenggara.',
    aboutDeveloperLabel: 'Pengembang / Developer',
    aboutVersionLabel: 'Versi Aplikasi',
    aboutSourceNote: 'Setiap catatan memisahkan fakta sejarah dari tradisi lisan dan tidak pernah menyimpan kata sandi pengguna.',
    saveProfile: 'Simpan Profil',
    saving: 'Menyimpan...',
    notificationsTitle: 'Notifikasi',
    noNotifications: 'Belum ada notifikasi baru.',
    markRead: 'Tandai dibaca',

    footerTagline: 'Wite Wuna · Muna Digital Cultural Heritage',
    footerDevCredit: 'Developed by Ivander',
  },
};
