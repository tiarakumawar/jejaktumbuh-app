// Pencarian yang toleran salah ketik (fuzzy search), dijalankan di HP tanpa library tambahan.
// Contoh: "pukesmas", "puskesmaz", dan "boromeus" tetap menemukan Puskesmas dan RS Santo Borromeus.

// Singkatan yang sering dipakai untuk fasilitas kesehatan
export const SINGKATAN = {
  pkm: ['puskesmas'],
  rs: ['rumah', 'sakit'],
  rsia: ['rumah', 'sakit', 'ibu', 'dan', 'anak'],
  rsgm: ['rumah', 'sakit', 'gigi', 'dan', 'mulut'],
  rsud: ['rumah', 'sakit', 'umum', 'daerah'],
  rsup: ['rumah', 'sakit', 'umum', 'pusat'],
};

// Jenis kecocokan per kata, makin kecil makin baik
const PERSIS = 0;
const AWALAN = 1;
const MIRIP = 2;

// Huruf kecil, buang aksen dan tanda baca, rapikan spasi
export function normalisasi(teks) {
  return String(teks ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

// Pecah menjadi kata, lalu ganti singkatan dengan kepanjangannya
export function kataKata(teks) {
  const hasil = [];
  for (const k of normalisasi(teks).split(' ')) {
    if (!k) continue;
    if (SINGKATAN[k]) hasil.push(...SINGKATAN[k]);
    else hasil.push(k);
  }
  return hasil;
}

// Batas salah huruf menurut panjang kata yang diketik
export function batasSalah(panjang) {
  if (panjang <= 3) return 0;
  if (panjang <= 5) return 1;
  return 2;
}

// Jarak Damerau-Levenshtein (versi optimal string alignment): tambah, hapus, ganti,
// atau tukar dua huruf bersebelahan dihitung satu kesalahan. Berhenti lebih awal kalau
// jaraknya pasti melebihi batas.
export function jarak(a, b, batas = Infinity) {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > batas) return batas + 1;
  const n = a.length;
  const m = b.length;
  let duaBaris = new Array(m + 1).fill(0);
  let sebelum = Array.from({ length: m + 1 }, (_, j) => j);
  for (let i = 1; i <= n; i++) {
    const kini = [i];
    let terkecil = i;
    for (let j = 1; j <= m; j++) {
      const beda = a[i - 1] === b[j - 1] ? 0 : 1;
      let d = Math.min(sebelum[j] + 1, kini[j - 1] + 1, sebelum[j - 1] + beda);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d = Math.min(d, duaBaris[j - 2] + 1);
      }
      kini[j] = d;
      if (d < terkecil) terkecil = d;
    }
    if (terkecil > batas) return batas + 1;
    duaBaris = sebelum;
    sebelum = kini;
  }
  return sebelum[m];
}

// Cocokkan satu kata yang diketik dengan daftar kata di dokumen.
// Hasil: { jenis, salah, kata } untuk kecocokan terbaik, atau null.
function cocokKata(q, daftarKata, bolehMirip) {
  let terbaik = null;
  const batas = batasSalah(q.length);
  for (const k of daftarKata) {
    let calon = null;
    if (k === q) calon = { jenis: PERSIS, salah: 0, kata: k };
    else if (k.startsWith(q)) calon = { jenis: AWALAN, salah: 0, kata: k };
    else if (bolehMirip && batas > 0) {
      const d = jarak(q, k, batas);
      if (d <= batas) calon = { jenis: MIRIP, salah: d, kata: k };
    }
    if (calon && (!terbaik || calon.jenis < terbaik.jenis || (calon.jenis === terbaik.jenis && calon.salah < terbaik.salah))) {
      terbaik = calon;
      if (calon.jenis === PERSIS) break;
    }
  }
  return terbaik;
}

// Siapkan indeks kata untuk setiap item. "bidang" adalah fungsi item => [teks, ...] atau daftar nama kolom
// (['name', 'spesialisasi']); bidang pertama dianggap nama (diutamakan saat mengurutkan).
// Bidang dengan indeks >= bidangMirip hanya dicocokkan persis atau awalan (misalnya isi artikel yang panjang).
export function buatIndeks(items, bidang, bidangMirip = Infinity) {
  const ambil = typeof bidang === 'function' ? bidang : (item) => (bidang || []).map((k) => item?.[k]);
  return (items || []).map((item, urutan) => ({
    item,
    urutan,
    bidang: (ambil(item) || []).map((teks, i) => ({ kata: [...new Set(kataKata(teks ?? ''))], mirip: i < bidangMirip })),
  }));
}

// Cari di indeks. Semua kata yang diketik harus cocok (di bidang mana pun).
// Urutan hasil: cocok persis dulu, lalu awalan, lalu yang paling mirip; kecocokan di nama didahulukan.
// Hasil: { hasil: [item], koreksi: teks pencarian setelah dikoreksi, atau null }
export function cari(indeks, kueri) {
  const kata = kataKata(kueri);
  if (!kata.length) return { hasil: indeks.map((x) => x.item), koreksi: null };

  const cocok = [];
  for (const entri of indeks) {
    let skor = 0;
    let jenisTerburuk = PERSIS;
    const perbaikan = [];
    let semua = true;
    for (const q of kata) {
      let terbaik = null;
      let diNama = false;
      entri.bidang.forEach((b, i) => {
        const c = cocokKata(q, b.kata, b.mirip);
        if (c && (!terbaik || c.jenis < terbaik.jenis || (c.jenis === terbaik.jenis && c.salah < terbaik.salah))) {
          terbaik = c;
          diNama = i === 0;
        }
      });
      if (!terbaik) {
        semua = false;
        break;
      }
      jenisTerburuk = Math.max(jenisTerburuk, terbaik.jenis);
      skor += terbaik.jenis * 10 + terbaik.salah + (diNama ? 0 : 1);
      perbaikan.push(terbaik.jenis === MIRIP ? terbaik.kata : q);
    }
    if (semua) cocok.push({ entri, skor, jenisTerburuk, perbaikan });
  }

  cocok.sort((a, b) => a.jenisTerburuk - b.jenisTerburuk || a.skor - b.skor || a.entri.urutan - b.entri.urutan);

  // Tampilkan koreksi hanya kalau hasil teratas ditemukan lewat kata yang mirip (bukan persis/awalan)
  let koreksi = null;
  if (cocok.length && cocok[0].jenisTerburuk === MIRIP) {
    koreksi = cocok[0].perbaikan.join(' ');
  }
  return { hasil: cocok.map((c) => c.entri.item), koreksi };
}
