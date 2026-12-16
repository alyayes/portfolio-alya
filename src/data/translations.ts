import type { ContentOverlay } from './portfolio';

/**
 * Indonesian version of the portfolio content.
 * The CMS stores content in English; these values replace the English text when the visitor picks "ID".
 * Projects and experiences are matched by their id. Anything left out here falls back to English.
 */
export const idOverlay: ContentOverlay = {
  person: {
    role: 'Full Stack Developer & Pecinta UI',
    greeting: 'Hai, aku',
    tagline:
      'Merancang antarmuka yang tenang dan menyenangkan, serta produk full-stack yang andal dengan sentuhan detail yang lembut.',
    availability: 'Terbuka untuk kolaborasi & peran full-time',
    portraitAlt: 'Foto Alya Permata tersenyum di studio kreatif yang cerah',
    polaroidNote: 'chai latte + grid piksel ♡',
  },
  stickyFacts: {
    yellow: 'Bikin layout CSS pertamaku di umur 14 untuk blog diary piksel!',
    mint: 'Stack favorit: TypeScript, React & teh melati hangat.',
  },
  about: {
    heading: 'Sedikit tentang aku',
    lead: 'Halo, aku Alya Permata Nur Fajri, full stack web developer asal Bandung yang mengubah ide menjadi aplikasi web yang tampil menarik dan berjalan andal.',
    paragraphs: [
      'Aku mengerjakan seluruh prosesnya, mulai dari merancang antarmuka hingga membangun API dan database, dengan React, TypeScript, Express, dan Laravel. Project-ku yang sudah live antara lain aplikasi keuangan, CMS e-commerce, dan platform undangan pernikahan digital.',
      'Saat ini aku menempuh D3 Sistem Informasi di Telkom University. Lewat organisasi dan kepanitiaan kampus, aku terbiasa berkomunikasi dengan jelas, bekerja sama dalam tim, dan menyelesaikan pekerjaan tepat waktu.',
    ],
    education: [
      {
        degree: 'Teknik Komputer dan Jaringan',
        period: '2021 — 2024',
        note: 'Bandung, Indonesia · tempat aku pertama belajar jaringan dan perangkat keras komputer',
      },
      {
        degree: 'D3 Sistem Informasi',
        period: '2024 — Sekarang',
        note: 'Bandung, Indonesia · fokus pada pengembangan web',
      },
    ],
  },
  contact: {
    heading: 'Yuk, bikin sesuatu yang manis',
    subtext:
      'Punya ide produk, tawaran peran di bidang creative engineering, atau sekadar ingin menyapa? Inbox-ku selalu terbuka.',
  },
  achievements: {
    'iyc-2026': {
      event: '5th International Youth Conference',
      awards: ['Silver Medal · Kategori Food', 'Favorite Paper'],
      date: '21–22 Nov 2026',
      description:
        'Mempresentasikan paper-ku di konferensi pemuda internasional yang diikuti peserta dari beberapa negara, dan pulang membawa dua penghargaan: Silver Medal kategori Food dan Favorite Paper.',
      imageAlt: 'Alya memegang papan Silver Medal dan Favorite Paper serta piala di 5th IYC, Malaysia',
    },
  },
  experience: {
    'kroombox-marketing-intern': {
      role: 'Head of Marketing',
      period: 'Jun 2026 — Sekarang',
      description:
        'Memimpin tim marketing di startup Kroombox dengan merencanakan dan menjalankan kegiatan marketing perusahaan.',
      skills: ['Marketing', 'Kepemimpinan', 'Manajemen Tim'],
      imageAlt: 'Tim Kroombox di Forum Nasional Pemerintah Digital & Rakernas AISINDO 2026, Telkom University',
    },
    'iyc-2026-seminar': {
      role: 'Peserta Seminar Internasional',
      description:
        'Mengikuti seminar internasional yang digelar bersama 2nd IFLC, 5th IYC, 2nd ISF, dan INOVATECH 2026 di Kuala Lumpur, Malaysia, yang diselenggarakan oleh Sentosa Foundation, Nusantara Muda, International Student Festival, dan Next Impact bersama INSAN, Universiti Sains Islam Malaysia.',
      skills: ['Riset', 'Penulisan Akademik', 'Networking'],
      imageAlt: 'Sertifikat peserta seminar internasional di 5th International Youth Conference, Malaysia',
    },
    'grabitfast-aet-2026': {
      role: 'Academic and Evaluation Team',
      period: 'Jun 2025 — Feb 2026',
      description:
        'Menjadi bagian dari Academic and Evaluation Team di GRAB IT FAST 2026, mendukung sisi akademik dan evaluasi acara. Aku juga memegang sub divisi sertifikat: menyiapkan, mengecek, dan membagikan sertifikat peserta.',
      skills: ['Evaluasi', 'Pengelolaan Sertifikat', 'Teliti'],
    },
    'pkkmb-discipline-2025': {
      role: 'Tim Kedisiplinan & Motivasi (Komdis)',
      period: 'Mei 2025 — Sep 2025',
      description:
        'Menjadi bagian dari komisi disiplin (Komdis) di PKKMB Telkom University 2025, menjaga acara tetap tertib, menegakkan aturan, dan memotivasi mahasiswa baru agar tetap semangat mengikuti rangkaian kegiatan.',
      skills: ['Kedisiplinan', 'Public Speaking', 'Kerja Tim'],
    },
    'search-design-coordinator': {
      role: 'Koordinator Club Study Design',
      description:
        'Mengoordinasikan Club Study Design dengan mengelola anggota, menjalankan sesi mentoring desain, dan mengikuti berbagai program kerja organisasi, termasuk memimpin divisi acara di CR Youth 2026.',
      skills: ['Kepemimpinan', 'Mentoring', 'Desain UI/UX', 'Manajemen Acara'],
      imageAlt: 'Anggota Club Study Design SEARCH berfoto bersama setelah sesi trial class',
    },
    'budi-pekerti-community': {
      role: 'Anggota Divisi Pengabdian Masyarakat',
      period: 'Des 2024 — Des 2025',
      description:
        'Melaksanakan kegiatan sosial seperti aksi berbagi ke panti asuhan dan panti jompo, serta menyelenggarakan webinar dan seminar.',
      skills: ['Kerja Tim', 'Penyelenggaraan Acara', 'Komunikasi'],
      imageAlt: 'Tim Budi Pekerti bersama penghuni Panti Sosial Tresna Werdha saat aksi sosial di Bandung',
    },
    'kolab-member': {
      role: 'Anggota',
      description: 'Berkolaborasi dengan anggota lain untuk membuat berbagai proyek bersama.',
      skills: ['Kolaborasi', 'Kerja Tim'],
    },
  },
  projects: {
    kroomoney: {
      category: 'Full Stack',
      summary:
        'Dasbor keuangan internal startup Kroombox untuk mencatat, memantau, dan menganalisis seluruh transaksi secara real-time.',
      coverAlt: 'Landing page Kroomoney dengan judul Kelola Semua Transaksi Keuangan',
      challenge:
        'Kroombox membutuhkan satu tempat untuk mencatat dan memantau keuangan operasional harian di setiap divisi.',
      solution:
        'Membangun portal keuangan terpusat untuk karyawan dengan pencatatan otomatis, tagihan internal, dan analitik interaktif.',
      highlights: [
        'Dasbor arus kas real-time dengan laporan keuangan otomatis',
        'Invoice elektronik dengan pengingat pembayaran terjadwal',
        'Perhitungan saldo, laba, dan rugi secara otomatis',
        'Enkripsi end-to-end, kontrol akses, dan log audit aktivitas',
      ],
    },
    'paud-husnul-khoir': {
      category: 'Front-end',
      summary:
        'Website sekolah yang ceria untuk PAUD Husnul Khoir di Bandung, berisi program belajar, galeri kegiatan, berita, dan kontak untuk orang tua.',
      coverAlt: 'Landing page PAUD Husnul Khoir dengan judul Tumbuh & Berkembang',
      challenge:
        'Sekolah membutuhkan kehadiran online yang ramah agar orang tua bisa mengenal program dan menghubungi sekolah.',
      solution: 'Merancang landing page yang cerah dan responsif dengan halaman profil, galeri, berita, dan kontak.',
      highlights: [
        'Bagian kurikulum sentra, pendidikan karakter, dan kelas interaktif',
        'Halaman galeri kegiatan dan berita untuk orang tua',
        'Info kontak dan lokasi dengan tautan cepat ke pendaftaran',
      ],
    },
    'kwt-community-app': {
      category: 'Front-end',
      summary:
        'Aplikasi komunitas dari project Bestari untuk ibu-ibu KWT Melati Sorgum, tempat anggota membaca informasi terbaru, berdiskusi satu sama lain, dan melihat jadwal kegiatan.',
      coverAlt: 'Landing page aplikasi komunitas KWT Melati Sorgum dengan judul Menanam Bersama, Tumbuh Bersama',
      challenge: 'Kelompok tani membutuhkan ruang digital sederhana untuk tetap terhubung dan mencatat hasil panen.',
      solution:
        'Membangun front-end aplikasi komunitas dengan fitur informasi, ruang diskusi anggota, dan jadwal kegiatan.',
      highlights: [
        'Papan informasi berisi kabar terbaru untuk anggota',
        'Ruang diskusi tempat ibu-ibu saling berbagi',
        'Jadwal kegiatan agar tidak ada acara kelompok yang terlewat',
        'Fitur daftar dan masuk untuk anggota',
      ],
    },
    lapakq: {
      category: 'Full Stack',
      summary:
        'Pembuat toko online untuk UMKM: buat link toko, kelola produk dan stok dari HP, lalu terima pembayaran lewat QRIS atau transfer bank.',
      coverAlt: 'Landing page LapakQ dengan judul Daftarkan nama tokomu sekarang',
      challenge: 'Pelaku UMKM ingin punya toko online sendiri tanpa perlu keahlian teknis.',
      solution:
        'Membangun CMS tempat siapa pun bisa membuka toko dalam hitungan menit, mengelola produk dari HP, dan membagikan link toko pribadi.',
      highlights: [
        'Alamat toko pribadi seperti tokomu.lapakq.com',
        'Pengelolaan produk, harga, varian, dan stok dari HP',
        'Pemrosesan pesanan dengan resi otomatis ke WhatsApp',
        'Pembayaran QRIS dan transfer bank',
      ],
    },
    looksee: {
      category: 'Full Stack',
      summary:
        'Aplikasi fashion yang merekomendasikan outfit sesuai mood dan preferensi gaya pengguna, lengkap dengan style journal, tren komunitas, dan toko.',
      coverAlt: 'Landing page LOOKSEE dengan judul New Woman Tops Collection',
      challenge: 'Banyak orang kesulitan menentukan pakaian setiap hari dan mengikuti gaya yang sedang tren.',
      solution:
        'Membangun aplikasi web Laravel yang menyarankan outfit dari slider mood dan preferensi pribadi, lalu menghubungkannya ke produk yang siap dibeli.',
      highlights: [
        'Rekomendasi outfit berdasarkan mood dan preferensi gaya',
        "Style Journal dan Today's Outfit untuk inspirasi harian",
        'Tren komunitas dengan postingan, like, dan komentar',
        'Keranjang, checkout, dan pembayaran dengan dasbor admin',
      ],
    },
    sakralin: {
      category: 'Full Stack',
      summary:
        'Platform undangan pernikahan digital dengan desain bebas iklan, link personal untuk setiap tamu, pesan WhatsApp siap kirim, dan kado yang masuk utuh ke pengantin.',
      coverAlt: 'Landing page Sakralin yang menampilkan undangan pernikahan di layar HP',
      challenge: 'Pasangan ingin undangan digital yang personal dan elegan, tanpa iklan dan tanpa potongan kado.',
      solution:
        'Membangun platform undangan dengan katalog desain, link personal untuk tamu, dan pesan WhatsApp yang terisi otomatis.',
      highlights: [
        'Undangan bebas iklan yang terbuka dalam kurang dari satu detik',
        'Link dan sapaan personal untuk setiap tamu',
        'Pesan WhatsApp dengan nama tamu yang terisi otomatis',
        'Katalog desain dari adat nusantara hingga modern, termasuk tema 3D',
      ],
    },
  },
};
