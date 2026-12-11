// Keadaan penghubungan anak ke faskes (kontrak 1.4.2, /facility-links).
// Tidak meng-import modul React Native supaya bisa dites dengan node --test.

const terbaru = (a, b) => String(b.created || '').localeCompare(String(a.created || ''));

// child: data anak (facility_id dan facility_name diisi server setelah pengajuan diterima).
// links: pengajuan milik anak itu (boleh campur anak lain; disaring di sini).
// Hasil:
//   terhubung: { id, name, linkId } atau null  (faskes yang berlaku sekarang)
//   menunggu:  { id, name, linkId } atau null  (pengajuan yang menunggu keputusan petugas)
//   ditolak:   { id, name, alasan, linkId, baru } atau null  (pengajuan TERAKHIR ditolak dan tidak ada yang menunggu;
//              baru = belum dilihat orang tua, kontrak 1.5.0 dilihat_orang_tua_at)
//   keadaan:   'belum' | 'menunggu' | 'terhubung' | 'terhubung_menunggu' | 'ditolak'
export function keadaanFaskes(child, links = []) {
  const milik = (links || []).filter((l) => l.child === child?.id).sort(terbaru);
  const diterima = milik.find((l) => l.status === 'diterima');
  const tunggu = milik.find((l) => l.status === 'menunggu');
  const fid = child?.facility_id || diterima?.facility_id || '';
  const terhubung = fid ? {
    id: fid,
    name: child?.facility_name || diterima?.facility_name || 'Fasilitas kesehatan',
    linkId: diterima && diterima.facility_id === fid ? diterima.id : diterima?.id || null,
  } : null;
  const menunggu = tunggu ? { id: tunggu.facility_id, name: tunggu.facility_name || 'Fasilitas kesehatan', linkId: tunggu.id } : null;
  const akhir = milik[0];
  const ditolak = !menunggu && akhir?.status === 'ditolak'
    ? {
      id: akhir.facility_id, name: akhir.facility_name || 'Fasilitas kesehatan', alasan: akhir.alasan || '', linkId: akhir.id,
      baru: !akhir.dilihat_orang_tua_at,
    } : null;
  let keadaan = 'belum';
  if (terhubung && menunggu) keadaan = 'terhubung_menunggu';
  else if (terhubung) keadaan = 'terhubung';
  else if (menunggu) keadaan = 'menunggu';
  else if (ditolak) keadaan = 'ditolak';
  return { terhubung, menunggu, ditolak, keadaan };
}

// Pengajuan ditolak yang belum dilihat orang tua (untuk badge dan POST /facility-links/{id}/dibaca)
export const ditolakBelumDilihat = (links = []) => (links || []).filter((l) => l.status === 'ditolak' && !l.dilihat_orang_tua_at);
