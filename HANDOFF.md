# Nusa Lab • serah terima set statis

Dua cerita berdiri sendiri. Buka file Blender di `episode/build/cell/` atau `episode/build/guard/`. Setiap file memiliki tekstur tertanam. Set ini memakai Blender Cycles CPU. Template Three.js dan Remotion lama tetap di tempatnya. Belum ada integrasi pemutaran Blender di Remotion.

## Urutan dan ruang

Satuan meter, Z ke atas. Lantai interior berada di Z=0. Tampak depan menghadap −Y. JSON di samping setiap file .blend mencatat koordinat dunia origin seluruh objek. Origin modul lantai berada di sisi bawahnya. JSON ini memuat posisi, bukan ukuran collision.

| File | Posisi penting |
|---|---|
| cell/01-campus | Pintu masuk X=0, Y=−0.27. Trotoar Z=0.16. Parkir Y=−5.95, jalan Y=−14. |
| cell/02-registration | Meja (−0.54,0.52), kontrak dan uang properti di atasnya. Antrean di kanan. |
| cell/03-corridor | Lorong sepanjang 18 m, X=±2.15 untuk pintu. Gerbang jeruji Y=−3, lorong tengah bebas. |
| cell/04-cell | Ruang 5 × 6 m. Pintu (0.46,3.055). Tempat tidur di kiri, toilet dan wastafel di kanan. Tally.Origin menandai decal 90 garis dalam 18 kelompok. |
| cell/05-control | Dinding CCTV Y≈3. Tiga feed statis dari QC, pembacaan 45 jam. |
| cell/06-food | Troli (−0.38,−0.39), baki Meal.04 di Z=0.837. Pintu layanan X=2.39. |
| cell/07-payment | Tata ruang kantor yang sama dengan set 02, papan hasil dan brankas. Uang simulasi tidak menyatakan total pembayaran. |
| guard/01-contract | Kontrak tujuh hari Rp1 miliar. |
| guard/02-watch | Pintu merah (0.32,3.555). Penjaga di sisi −Y, Message di lantai Y=3.22, Pass.UnderDoor pada Z=0.007. |
| guard/03-inside | Salinan ruang tersambung dengan pesan di sisi dalam Y=3.84 dan papan Rp2 miliar di Y=8.89. Gunakan satu file saja untuk shot yang melewati pintu. |

`guard/voice.wav` adalah lampiran terakhir, mono 24 kHz, 56,31 detik. `guard/beats.json` memuat perkiraan waktu transkripsi Whisper small bahasa Indonesia. Waktu perlu dicocokkan lagi saat penyuntingan. `cell/beats.json` mengikuti brief tertulis tanpa audio. Tiga makanan dianggap satu hari. Sembilan puluh makanan dalam interval setengah jam menghasilkan 45 jam. Jangan gunakan WAV penjaga untuk sel.

## Kontrol

- Putar Door.07.Pivot lokal Z positif untuk membuka. Door.07.Grip berputar di Y lokal dan Door.07.Touch adalah titik sentuh gagang. Frame, Hinge, Leaf serta Handle terpisah. Nomor berubah di lorong. HatchPivot berputar di X lokal sekitar +90°. Hatch.Opening adalah pemotong Boolean tersembunyi, abaikan saat raycast. Tray.Pass menandai tengah lubang. Gerakkan induk Meal.xx beserta isinya melalui Meal.Grip. Contract, Cash, Message, suitcase dan briefcase dapat dipindah sendiri.
- Karakter memakai `templates/bridge/toon.ts` dengan opsi tambahan. `episode/art.mjs` menggambar tiap pose statis di Chromium. Ubah `episode/poses.json` sesuai nama setelah Cast. Pilihan peran adalah hero, recruit, read, agent, cashier, guard, cook, guest, guest2 dan inside. Tiga pertama merupakan variasi pria utama. Ekspresi hanya ada pada manusia.
- Gunakan headTilt, tilt (derajat), blink, look (−1 sampai 1), expr, dan rig.face dengan eye, brow, mouth sesuai tipe FACE di toon.ts. Dalam posisi berdiri, rig.limbs.left atau right menerima hand, elbow, knee dan foot dalam koordinat desain 600 × 1000 dari kiri atas. Contoh `"right":{"hand":[470,480],"elbow":[430,550]}`. Render ulang agar tekstur dan Hand.*.L/R mengikuti. Mesh Cast berupa kartu 2.5D. Saat menggerakkan kamera nanti, arahkan yaw karakter seperti loop QC di scene.py. Tidak ada rig tulang atau IK otomatis.
- Modifier Collision terpasang pada mesh lingkungan dan properti padat. Kartu gambar dan kertas tipis dikecualikan. Untuk gerak karakter, gunakan raycast dan koreksi kaki secara eksplisit. Periksa lintasan saat blocking, terutama di dekat jeruji dan meja.
- Atur Ceiling.key, Edge, Signal, Sun, World, exposure AgX dan fungsi finish di scene.py. Cycles memberi bayangan kontak, pantulan dan cahaya pantul. Bump dan roughness memakai citra tekstur. Tidak semua material memiliki normal map tersendiri. Bloom dan denoise ada di tahap JPEG. Set dimuat satu per satu, mesh berulang berbagi data. Belum diperlukan LOD terpisah pada ukuran QC.

## Cloud dan reproduksi

Diuji di Linux x86-64 dengan Blender 4.3.2, Node 24, Python 3.12, Chromium headless, FFmpeg, font DejaVu, kuota 4 CPU, 32 GiB RAM, disk awal 60 GiB bebas tanpa GPU yang terdeteksi. Jalankan dari root repo.

```bash
cd episode
./setup.sh
npm test
./render.sh
# Hanya set tertentu
./render.sh guard/02-watch cell/04-cell
# Simpan ulang semua set tanpa kamera atau render ulang foto
node art.mjs
.venv/bin/python feeds.py
SAVE=1 VIEWS='' blender -b -t 4 --python-exit-code 1 -P scene.py --
```

Setup menginstal dependensi Node, Python dan Intel Open Image Denoise CPU dari download.json dengan verifikasi hash. Dibutuhkan Python dengan venv, Node, npm dan curl. Blender, Chromium dan FFmpeg sudah tersedia di cloud ini. Instalasi via apt pada image lain memerlukan izin sistem dan versi Blender yang kompatibel. Set CHROMIUM bila jalur berbeda. Skrip render penuh menimpa hasil build termasuk .blend. Simpan perubahan manual dalam salinan sebelum menjalankan ulang.

Kamera QC dibuat sesudah .blend disimpan. Default WIDTH=648 SPP=7 THREADS=4, seed 7. Gunakan lebar kelipatan 3. PNG mentah dan JPG hasil denoise berada di build. Untuk membangun feed CCTV, sediakan foto wide sel, koridor dan distribusi terlebih dahulu. sheets.py menghasilkan dua galeri dan photos.zip. verify.py membuka kembali set, memeriksa gambar, material, collision, celah dan pivot melalui raycast serta ketiadaan kamera dan aksi.

## Aset dan batas QC

[Lihat kredit dan lisensi](episode/assets/CREDITS.md). 40 OBJ dan 6 GLB disertakan. Jalankan `sha256sum -c assets/inventory.sha256` dari episode. Manifest unduhan hanya untuk alat denoise. Jangan menghapus atribusi dan lisensi sumber saat mendistribusikan.

Koleksi lama memuat karakter dan contoh, tanpa model siap pakai untuk fasilitas ini. Katalog langsung Poly Haven, BlenderKit, Sketchfab, ambientCG dan Kenney diblokir jaringan saat pencarian. Sumber diperoleh dari GitHub. Pratinjau Sweet Home 3D dan render uji Kenney menjadi dasar pemilihan.

| Kelompok | Hasil perbandingan |
|---|---|
| Gedung | N memiliki pita kaca dan volume lebar, K cocok sebagai sayap rendah, M terlalu tinggi. |
| Ranjang | day_bed_frame memiliki detail pipa dan kasur sederhana. iron_bed berhias, adjustable-hospital-bed terlalu klinis. |
| Meja | officeTable memiliki laci, kaki dan panel depan. desk_table dan glass_table_office lebih terbuka. |
| Keamanan | CCTV kubah untuk plafon, surveillanceCamera dengan braket untuk dinding. Kamera tidak diberi wajah. |
| Sanitasi | toiletsUnit konvensional, modernToilet lebih dekoratif, japanese-toilet lebih besar. |
| Penyajian | waitress-table-on-wheels memiliki tiga tingkat dan roda, hospital-table-on-wheels hanya satu permukaan, shopping-cart kurang sesuai untuk baki. |

QC mencakup tiga sudut per file. Eksterior modular masih bergaya sederhana dan tidak memiliki interior gedung di balik setiap kaca. Set sel dan koridor terpisah, demikian juga kantor dan dapur. Gabungkan sebelum mengambil gambar menembus pintu antarset. Ruang penjaga sudah tersambung. Foto adalah bukti kerja horizontal. Detail kecil dapat melunak akibat denoise. Kamera vertikal, gerak, perubahan hari dan malam, dan sinkronisasi akhir belum dibuat.

# Animasi GUARD • preview 540x960

Episode GUARD sudah dianimasikan penuh dari tiga set guard tanpa menimpa file di `episode/build/guard/`. Hasil: `episode/build/anim/Preview.mp4` (540x960, 30 fps, 9:16, 56,31 detik, suara asli `guard/voice.wav` tanpa diubah). Render final 1080p belum dibuat.

## Pipeline

Semua skrip di `episode/anim/`. Jalankan dari `episode/`.

```bash
.venv/bin/python anim/align.py          # guard/words.json dari transkrip + VAD
blender -b -t 4 -P anim/build.py        # build/anim/scenes/guard-office|vigil.blend + poses-*.json
rm -rf build/anim/cast && node anim/cast.mjs   # gambar pose karakter per frame (toon.ts)
blender -b -t 4 -P anim/render.py -- [set=vigil] [frames=1366-1516] [scale=0.5 spp=4 out=DIR]
.venv/bin/python anim/post.py           # subtitle, kilat potong, SFX, mix, Preview.mp4
blender -b -t 4 -P anim/compare.py      # A (Codex) vs B (anime golden hour) PNG
.venv/bin/python anim/sheet.py          # build/anim/compare/AB.jpg
```

- `timeline.py` memuat semua shot, kunci kamera (lensa, fokus, easing), mood cahaya, prop (pintu, gagang, ketukan, kertas, layar timer) dan cast. Ubah di sini lalu jalankan ulang build, cast dan render.
- `look.py` menerapkan look B: material premium, jendela Kenney di dinding kiri, matahari golden hour, HDRI, dan compositor (Kuwahara, garis tinta selektif dari normal dan depth, glow, grade per mood, vignette). Freestyle dimatikan karena 6 detik per frame.
- Mood: golden (kantor dan hari 1), dusk, night mulai 35,6 detik. Motion blur mati. DOF ringan dengan rack focus.
- Karakter tetap kartu 2.5D dari `toon.ts`. Perubahan `toon.ts` hanya aditif: opsi `front` dan `over` pada lengan.
- Twist dijaga: sebelum `REVEAL_AT` (52,95 detik) kartu `inside` disembunyikan dan papan Rp2.000.000.000 diganti layar mati.
- `render.py` melewati PNG yang sudah ada, jadi render dapat dilanjutkan. Hapus `build/anim/frames` bila timeline berubah. Selalu hapus `build/anim/cast` sebelum `cast.mjs` agar indeks pose tidak bergeser.
- SFX disintesis oleh `templates/audio` (ketukan, langkah, kertas, gagang logam, derit, ambience). Loudness akhir sekitar -16 LUFS integrated, puncak -1,3 dBFS (loudnorm satu lintasan, target -14).

## Cloud tanpa Blender

Cloud ini tidak memiliki biner Blender dan download.blender.org diblokir. Dipakai modul `bpy==4.3.0` di venv Python 3.11 dengan pembungkus `blender` kecil yang meniru `blender -b -t N -P skrip -- arg`. Peringatan "file written by newer Blender" aman. Di mesin dengan Blender 4.3 asli, perintah di atas berjalan langsung.

## Kendala yang diketahui

- Satu kata narasi tidak jelas pada ASR ("Apakah kamu akan menerimanya?"). Periksa `guard/words.json` bila subtitle meleset.
- Waktu kata diperkirakan dari VAD dan suku kata, bukan timestamp kata ASR. Toleransi sekitar 0,1 detik.
- Render sekitar 8,5 detik per frame di 4 CPU (sekitar 4 jam untuk 1690 frame). Pecah per rentang frame bila batas waktu perintah pendek.
- Karakter masih kartu billboard. Dari sudut tajam ke samping, kartu terlihat tipis. Jaga kamera tetap dekat arah depan kartu.
