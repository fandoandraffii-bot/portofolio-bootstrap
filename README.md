Portofolio Pribadi — Fando Andrafi Naufal Athaa

Website portofolio pribadi modern bergaya iOS Liquid Glass untuk Fando Andrafi Naufal Athaa yang menampilkan profil, hobi, proyek pengembangan web dan jaringan komputer, sertifikat pencapaian, pemutar musik terintegrasi, serta buku tamu interaktif.

Deskripsi Proyek

Website ini dirancang sebagai media personal branding dan etalase karya dengan antarmuka transparan berlapis (glassmorphism), animasi transisi yang halus, dan berbagai elemen interaktif:

Preloader & Latar Belakang Dinamis

Layar pemuatan (preloader) dengan indikator persentase 0% – 100% sebelum masuk ke halaman utama.

Animasi latar belakang luar angkasa dengan bintang berkelip, bintang jatuh (shooting stars), dan efek paralaks yang mengikuti gerakan kursor.

Efek suara sentuhan (tactile click SFX) berbasis Web Audio API yang dapat diaktifkan/dinonaktifkan melalui tombol pada navbar.

Hero & Interactive iOS Liquid Glass Bento Hub

Teks perkenalan dengan animasi ketikan otomatis (typing effect) serta tautan cepat ke media sosial (GitHub, Instagram, dan TikTok).

Interactive Bento Hub dengan 4 mode widget interaktif:

MikroTik RouterOS Terminal: Simulasi status jaringan (ether1-WAN: UP), monitoring ping dan CPU, serta tombol perintah interaktif (whoami, network, projects, hobbies).

FUT Player Card 3D: Kartu profil bergaya pemain sepak bola holografik dengan efek kemiringan 3D mengikuti gerakan kursor.

Speedometer Otomotif: Panel gauge RPM & KM/H digital lengkap dengan indikator transmisi gigi dan tombol Gas / Rev RPM interaktif.

Piringan Vinyl Kaca: Disc transparan berputar dengan pengaturan kecepatan putaran (Normal, Turbo, Pause).

Tentang Saya (About) & Hobi

Ringkasan latar belakang di bidang jaringan komputer dan pengembangan web.

Bagian khusus yang menampilkan minat dan hobi utama: Sepak Bola, Gaming, dan Otomotif.

Portfolio (Projects, Certificates, Tech Stack)

Projects: Menampilkan proyek Aplikasi Kasir berbasis web dan Konfigurasi Jaringan MikroTik, lengkap dengan halaman detail proyek dan pratinjau gambar.

Certificates: Galeri sertifikat kompetensi dan prestasi turnamen yang dilengkapi fitur lightbox layar penuh saat diklik.

Tech Stack: Daftar perangkat lunak dan teknologi yang dikuasai.

Pemutar Musik Spotify & Buku Tamu

Spotify Embed Player dengan pilihan album dan lagu yang dapat langsung diputar di halaman.

Formulir Kontak & Kolom Komentar: Pengunjung dapat mengirim pesan maupun meninggalkan komentar beserta unggahan foto profil opsional (tersimpan otomatis menggunakan localStorage).

Teknologi yang Digunakan

Struktur & Gaya Tampilan

HTML5: Struktur semantik halaman web.

CSS3 (Custom Properties & Glassmorphism): Pengaturan efek iOS Liquid Glass (backdrop-filter), animasi keyframe, serta tata letak responsif.

Bootstrap 5.3.3: Sistem grid responsif (container, row, col-*) dan utility classes.

Bootstrap Icons 1.11.3: Koleksi ikon antarmuka dan media sosial.

Google Fonts: Kombinasi tipografi Plus Jakarta Sans, JetBrains Mono, dan Anton.

Interaktivitas & Animasi

JavaScript (ES6+): Logika preloader, simulasi terminal MikroTik, fisika speedometer RPM, pemutar audio SFX (Web Audio API), smart image loader, serta penyimpanan komentar via localStorage.

GSAP (GreenSock Animation Platform) & ScrollTrigger 3.12.5: Animasi kemunculan judul per kata (word reveal) yang tersinkronisasi dengan posisi gulir layar.

Lenis 1.1.14: Efek smooth scrolling yang halus di seluruh halaman.

Motion 11.11.13: Animasi masuk kartu (inView), efek hover, dan respons sentuhan (press).

Integrasi Eksternal

Spotify Embed API: Pemutar musik album dan trek langsung di dalam halaman.

Susunan File & Cara Menjalankan

Letakkan seluruh file berikut secara sejajar dalam satu folder yang sama (tanpa subfolder):

├── index.html       # Halaman utama website
├── style.css        # Styling iOS Liquid Glass & responsivitas
├── script.js        # Logika interaktif, animasi, dan widget
├── README.md        # Dokumentasi proyek
├── pp.jpeg          # Foto profil utama
├── kasir.jpeg       # Screenshot proyek Aplikasi Kasir
├── mikrotik.jpeg    # Screenshot proyek Konfigurasi MikroTik
├── sertif.jpeg      # Sertifikat pencapaian & kompetensi
├── bola1.jpeg       # Sertifikat lomba sepak bola #1
├── bola2.jpeg       # Sertifikat lomba sepak bola #2
└── bola3.jpeg       # Sertifikat kursus komputer


Cara Menjalankan

Pastikan semua file di atas berada dalam satu folder yang sama.

Buka file index.html langsung menggunakan browser modern (Chrome, Edge, Firefox, atau Safari), atau jalankan menggunakan ekstensi Live Server di Visual Studio Code.