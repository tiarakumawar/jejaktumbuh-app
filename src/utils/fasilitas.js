// Jenis fasilitas kesehatan dan gaya ikonnya (dipakai di daftar fasilitas, detail, dan pemilih fasilitas)
export const JENIS = {
  posyandu: 'Posyandu',
  puskesmas: 'Puskesmas',
  klinik_tumbuh_kembang: 'Klinik Tumbuh Kembang',
  dokter_gigi_anak: 'Dokter Gigi Anak',
  rumah_sakit: 'Rumah Sakit',
};
const GAYA_JENIS = {
  posyandu: { icon: 'baby', tone: 'green' },
  puskesmas: { icon: 'puskesmas', tone: 'primary' },
  klinik_tumbuh_kembang: { icon: 'ruler', tone: 'orange' },
  dokter_gigi_anak: { icon: 'tooth', tone: 'red' },
  rumah_sakit: { icon: 'rumah-sakit', tone: 'primary' },
};
export const gayaJenis = (k) => GAYA_JENIS[k] || { icon: 'map-pin', tone: 'primary' };

// Biaya layanan: 0 berarti gratis atau belum dicantumkan
export function teksBiaya(fee) {
  const n = Number(fee) || 0;
  if (n <= 0) return 'Gratis atau belum dicantumkan';
  return `Rp${n.toLocaleString('id-ID')}`;
}
