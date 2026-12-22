export interface RamadhanDoaItem {
  id: string;
  nama: string;
  kategori: 'Puasa' | 'Malam Ramadhan' | 'Zakat & Idul Fitri';
  ar: string;
  tr: string;
  idn: string;
  keterangan?: string;
}

export const RAMADHAN_DOA_LIST: RamadhanDoaItem[] = [
  {
    id: 'niat-puasa-harian',
    nama: 'Niat Puasa Ramadhan (Harian)',
    kategori: 'Puasa',
    ar: 'نَوَيْتُ صَوْمَ غَدٍ عَنْ أَدَاءِ فَرْضِ شَهْرِ رَمَضَانَ هَذِهِ السَّنَةِ لِلَّهِ تَعَالَى',
    tr: "Nawaitu shauma ghadin 'an adā'i fardhi syahri ramadhāna hādzihis sanati lillāhi ta'ālā.",
    idn: 'Aku niat berpuasa esok hari untuk menunaikan kewajiban bulan Ramadhan tahun ini karena Allah Ta\'ala.',
    keterangan: 'Dibaca di malam hari hingga sebelum terbit fajar (waktu Subuh).',
  },
  {
    id: 'niat-puasa-sebulan',
    nama: 'Niat Puasa Ramadhan (Sebulan Penuh)',
    kategori: 'Puasa',
    ar: 'نَوَيْتُ صَوْمَ جَمِيعِ شَهْرِ رَمَضَانِ هَذِهِ السَّنَةِ فَرْضًا لِلَّهِ تَعَالَى',
    tr: "Nawaitu shauma jamī'i syahri ramadhāni hādzihis sanati fardhan lillāhi ta'ālā.",
    idn: 'Aku niat berpuasa di sepanjang bulan Ramadhan tahun ini sebagai kewajiban karena Allah Ta\'ala.',
    keterangan: 'Sebagai cadangan niat menurut mazhab Maliki jika lupa berniat di salah satu malam.',
  },
  {
    id: 'buka-puasa-shahih',
    nama: 'Doa Berbuka Puasa (HR. Abu Daud)',
    kategori: 'Puasa',
    ar: 'ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ',
    tr: "Dzahabazh zhama'u wabtallatil 'urūqu wa tsabatal ajru in syā'allāh.",
    idn: 'Telah hilang rasa haus, urat-urat telah basah, dan pahala telah tetap insya Allah.',
    keterangan: 'Dibaca sesudah membatalkan puasa (HR. Abu Daud no. 2357).',
  },
  {
    id: 'buka-puasa-populer',
    nama: 'Doa Berbuka Puasa (Allahumma Laka Shumtu)',
    kategori: 'Puasa',
    ar: 'اللَّهُمَّ لَكَ صُمْتُ وَبِكَ آمَنْتُ وَعَلَى رِزْقِكَ أَفْطَرْتُ بِرَحْمَتِكَ يَا أَرْحَمَ الرَّاحِمِينَ',
    tr: "Allāhumma laka shumtu wa bika āmantu wa 'alā rizqika afthartu birahmatika yā arhamar rāhimīn.",
    idn: 'Ya Allah, karena-Mu aku berpuasa, kepada-Mu aku beriman, dan dengan rezeki-Mu aku berbuka, dengan rahmat-Mu wahai Dzat Yang Maha Penyayang.',
  },
  {
    id: 'doa-lailatul-qadar',
    nama: 'Doa Malam Lailatul Qadar',
    kategori: 'Malam Ramadhan',
    ar: 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي',
    tr: "Allāhumma innaka 'afuwwun tuhibbul 'afwa fa'fu 'annī.",
    idn: 'Ya Allah, sesungguhnya Engkau Maha Pemaaf dan menyukai pemaafan, maka maafkanlah aku.',
    keterangan: 'Dianjurkan diperbanyak pada 10 malam terakhir Ramadhan (HR. Tirmidzi no. 3513).',
  },
  {
    id: 'doa-setelah-witir',
    nama: 'Bacaan Setelah Sholat Witir',
    kategori: 'Malam Ramadhan',
    ar: 'سُبْحَانَ الْمَلِكِ الْقُدُّوسِ',
    tr: 'Subhānal malikil quddūs (dibaca 3x, bacaan ketiga dipanjangkan).',
    idn: 'Maha Suci Allah, Raja Yang Maha Suci.',
    keterangan: 'Sunnah dibaca tiga kali seusai salam sholat Witir (HR. An-Nasa\'i).',
  },
  {
    id: 'niat-zakat-fitrah-diri',
    nama: 'Niat Zakat Fitrah (Untuk Diri Sendiri)',
    kategori: 'Zakat & Idul Fitri',
    ar: 'نَوَيْتُ أَنْ أُخْرِجَ زَكَاةَ الْفِطْرِ عَنْ نَفْسِي فَرْضًا لِلَّهِ تَعَالَى',
    tr: "Nawaitu an ukhrija zakātal fithri 'an nafsī fardhan lillāhi ta'ālā.",
    idn: 'Aku niat mengeluarkan zakat fitrah untuk diriku sendiri sebagai fardhu karena Allah Ta\'ala.',
  },
  {
    id: 'niat-zakat-fitrah-keluarga',
    nama: 'Niat Zakat Fitrah (Untuk Diri & Keluarga)',
    kategori: 'Zakat & Idul Fitri',
    ar: 'نَوَيْتُ أَنْ أُخْرِجَ زَكَاةَ الْفِطْرِ عَنِّي وَعَنْ جَمِيعِ مَا يَلْزَمُنِي نَفَقَاتُهُمْ شَرْعًا فَرْضًا لِلَّهِ تَعَالَى',
    tr: "Nawaitu an ukhrija zakātal fithri 'annī wa 'an jamī'i mā yalzamunī nafaqātuhum syar'an fardhan lillāhi ta'ālā.",
    idn: 'Aku niat mengeluarkan zakat fitrah untuk diriku dan seluruh orang yang nafkahnya menjadi tanggunganku menurut syariat, sebagai fardhu karena Allah Ta\'ala.',
  },
  {
    id: 'takbiran-idul-fitri',
    nama: 'Bacaan Takbir Idul Fitri',
    kategori: 'Zakat & Idul Fitri',
    ar: 'اللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ، لَا إِلَهَ إِلَّا اللَّهُ وَاللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ وَلِلَّهِ الْحَمْدُ',
    tr: "Allāhu akbar, Allāhu akbar, Allāhu akbar. Lā ilāha illallāhu wallāhu akbar. Allāhu akbar wa lillāhil hamd.",
    idn: 'Allah Maha Besar, Allah Maha Besar, Allah Maha Besar. Tidak ada tuhan selain Allah, dan Allah Maha Besar. Allah Maha Besar dan segala puji bagi-Nya.',
    keterangan: 'Dikumandangkan sejak terbenam matahari malam 1 Syawal hingga imam memulai sholat Idul Fitri.',
  },
  {
    id: 'niat-sholat-idul-fitri',
    nama: 'Niat Sholat Idul Fitri (Makmum)',
    kategori: 'Zakat & Idul Fitri',
    ar: 'أُصَلِّي سُنَّةً لِعِيدِ الْفِطْرِ رَكْعَتَيْنِ مَأْمُومًا لِلَّهِ تَعَالَى',
    tr: "Ushallī sunnatan li 'īdil fithri rak'ataini ma'mūman lillāhi ta'ālā.",
    idn: 'Aku berniat sholat sunnah Idul Fitri dua rakaat sebagai makmum karena Allah Ta\'ala.',
  },
];
