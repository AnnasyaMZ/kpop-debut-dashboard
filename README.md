# Dashboard Analisis Debut & Kesuksesan Grup K-Pop

Dashboard visualisasi data berbasis web yang dibangun menggunakan **HTML, CSS, JavaScript, dan Chart.js** untuk tugas mandiri **Pertemuan 14** mata kuliah **Visualisasi Data**.

## Identitas Penyusun
- **Nama:** Annasya Maulafidatu Zahra
- **NIM:** 2311102246
- **Kelas / Prodi:** IF 11 01 — S1 Teknik Informatika, Telkom University Purwokerto
- **Mata Kuliah:** Visualisasi Data (Tugas Mandiri Pertemuan 14)

## Tujuan Dashboard
Menyajikan perbandingan performa debut dan karier grup K-Pop lintas generasi—meliputi *organic YouTube views*, *music show wins*, dan *physical album sales*—secara interaktif, ringkas, dan responsif di desktop maupun smartphone.

## Sumber & Deskripsi Dataset
- **Sumber:** Kaggle — *K-pop Astrology: Debut Charts & Success* (mencakup 120 grup K-Pop lintas generasi pada rentang tahun debut 1996–2025).
- **Pengolahan Data:**
  - Normalisasi nilai numerik di sisi klien (`js/app.js`) agar format angka tetap konsisten dan terbaca oleh Chart.js.
  - Pengelompokan generasi berdasarkan tahun debut resmi: Gen 2 (2003–2011), Gen 3 (2012–2017), Gen 4 (2018–2022), dan Gen 5 (2023–2025), disertai catatan untuk grup sebelum Gen 2.
  - Mendukung pemuatan file utama `data/kpop_debut.csv` dengan *fallback* otomatis ke `data/kpop_debut_sample.json`.
- **Catatan Konteks:** Variabel astrologi pada dataset asli (`sun_sign`, `moon_phase`, `time_reliability`) diperlakukan sebagai catatan sekunder yang deskriptif, bukan indikator kausal kesuksesan karier.

## Penjelasan Visualisasi

Dashboard ini dirancang untuk membantu pengguna memahami lanskap kesuksesan grup K-Pop lintas generasi secara bertahap—mulai dari perbandingan peringkat individu, komposisi distribusi era, hingga tren historis dari waktu ke waktu. Seluruh visualisasi bersifat interaktif dan saling terhubung dengan panel filter generasi serta *dropdown* metrik di bagian atas.

### 1. Bar Chart — Top 10 Grup K-Pop (`#topGroupsChart`)
- **Tujuan Analitis:** Menampilkan perbandingan langsung 10 grup dengan capaian tertinggi pada cakupan data yang sedang aktif, sehingga pengguna dapat melihat kesenjangan performa antara pemimpin pasar dan grup lain secara cepat.
- **Konfigurasi Visual:** Menggunakan *horizontal bar chart* agar nama grup terbaca jelas tanpa terpotong. Sumbu kategori memuat nama grup yang diurutkan dari nilai tertinggi ke terendah, sedangkan sumbu nilai menampilkan besaran metrik secara dinamis sesuai pilihan (*Organic YouTube Views*, *Music Show Wins*, atau *Physical Album Sales*).
- **Interaktivitas:** Setiap batang dilengkapi *tooltip* yang menampilkan angka terformat secara lengkap. Data dan judul chart akan diperbarui otomatis setiap kali pengguna mengganti metrik di *dropdown* atau memilih filter generasi tertentu.

### 2. Pie Chart — Proporsi Komposisi Generasi (`#generationPieChart`)
- **Tujuan Analitis:** Menggambarkan distribusi serta proporsi jumlah grup K-Pop berdasarkan pengelompokan generasi (`Gen 2`–`Gen 5` serta catatan grup pre-Gen 2 bila tersedia) sehingga keseimbangan sampel dataset langsung terlihat.
- **Konfigurasi Visual:** Setiap irisan diberi warna kontras yang berbeda agar mudah dibedakan baik di layar desktop maupun smartphone, lengkap dengan *legend* dan informasi jumlah grup serta persentase pada *tooltip*.
- **Interaktivitas:** Berfungsi ganda sebagai kontrol filter visual—pengguna dapat mengklik atau mengetuk salah satu potongan generasi untuk langsung menyaring seluruh KPI, *Bar Chart*, *Line Chart*, dan tabel ke generasi tersebut. Status filter tetap sinkron dengan tombol *pill* generasi dan tombol **Reset**.

### 3. Line Chart — Tren Historis per Tahun Debut (`#debutTrendChart`)
- **Tujuan Analitis:** Mengamati dinamika industri K-Pop dari tahun debut ke tahun debut, baik dari sisi produktivitas kemunculan grup baru maupun perubahan rata-rata capaian performa antar era.
- **Konfigurasi Visual:** Sumbu X merepresentasikan urutan tahun debut (`1996–2025` sesuai cakupan data), sedangkan sumbu Y menyesuaikan mode yang dipilih:
  - **Mode *Jumlah Debut*:** Menghitung total grup yang debut pada setiap tahunnya untuk melihat tahun-tahun puncak regenerasi grup.
  - **Mode *Rata-rata Metrik*:** Menampilkan rata-rata *YouTube Views*, *Music Show Wins*, atau *Physical Album Sales* dari grup yang debut pada tahun tersebut.
- **Interaktivitas:** Pengguna dapat berpindah antar dua mode analisis melalui tombol *toggle* di sudut kanan atas kartu chart tanpa perlu memuat ulang halaman, serta melihat detail nilai tiap titik tahun melalui *tooltip*.

### 4. KPI Cards, Sorotan Analisis & Tabel Rincian Top 10
- **KPI Cards:** Menyajikan empat ringkasan cepat di bagian atas (*Total Grup*, *Total Music Show Wins*, *Grup dengan Views Tertinggi*, dan *Rentang Tahun Debut*) yang ikut dihitung ulang mengikuti filter aktif.
- **Sorotan Analisis (*Insight Strip*):** Menghasilkan ringkasan naratif otomatis mengenai grup pemimpin dan rata-rata capaian kelompok pada filter yang sedang dipilih.
- **Tabel Rincian Top 10:** Menyediakan data mentah yang terverifikasi (nama grup, agensi, tahun debut, generasi, *YouTube views*, jumlah *wins*, dan *physical album sales*) dalam format angka rapi (*tabular numbers*). Pada layar smartphone, dua kolom pertama (`#` dan `Grup`) dibuat *sticky* agar tetap terlihat saat tabel digeser ke samping.

## Teknologi yang Digunakan
- HTML5, CSS3 (Responsif Desktop & Mobile)
- JavaScript (ES6+)
- Chart.js (v4.4.7 via CDN)
- Hosting & Deployment: GitHub & Vercel

## Link & Pengujian
- **GitHub Repository:** https://github.com/AnnasyaMZ/kpop-debut-dashboard
- **Vercel Deployment (URL Publik):** https://kpop-debut-dashboard.vercel.app *(ganti jika URL domain publik dari Vercel berbeda)*
- **Uji Tampilan:** Diverifikasi pada browser desktop dan smartphone, termasuk *scroll* horizontal pada filter generasi dan tabel.

## Menjalankan Secara Lokal
1. *Clone* repository ini:
   ```bash
   git clone [https://github.com/AnnasyaMZ/kpop-debut-dashboard.git](https://github.com/AnnasyaMZ/kpop-debut-dashboard.git)
