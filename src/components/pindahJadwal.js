// Lembar "Pindah jadwal": pilih slot lain dari layanan yang sama (GET /service-slots), lalu PATCH scheduled_at.
// Dipakai orang tua (sesuai aksi dari server) dan petugas faskes.
import React, { useState } from 'react';
import { Text } from 'react-native';
import * as Api from '../services/ApiService';
import { PESAN, pesanUntukPengguna } from '../utils/pesanError';
import { slotTidakTersedia } from '../utils/jadwal';
import { teksWaktuServer } from '../utils/waktu';
import { PilihSlot } from './pilihDokter';
import { Button, InfoBox, s } from './ui';
import { LembarBawah } from './lembarAksi';

// catatan: penjelasan akibat pindah (misalnya konfirmasi hadir direset)
export function LembarPindah({ token, jadwal, catatan, onTutup, onSelesai }) {
  const [slot, setSlot] = useState(null);
  const [muatKe, setMuatKe] = useState(0);
  const [galat, setGalat] = useState('');
  const [proses, setProses] = useState(false);

  async function pindahkan() {
    if (!slot) { setGalat('Pilih tanggal dan jam baru.'); return; }
    setGalat('');
    setProses(true);
    try {
      onSelesai(await Api.pindahJadwal(token, jadwal.id, slot));
    } catch (e) {
      if (slotTidakTersedia(e)) {
        setGalat(PESAN.slotPenuh);
        setSlot(null);
        setMuatKe((n) => n + 1);
      } else setGalat(pesanUntukPengguna(e));
    } finally {
      setProses(false);
    }
  }

  // Kerangka lembar yang sama dengan lembar aksi (aman dari keyboard); tombol Pindahkan paling bawah
  return (
    <LembarBawah judul="Pindah jadwal" onTutup={onTutup}>
      <Text style={[s.muted, { marginBottom: 12 }]}>
        Sekarang: {teksWaktuServer(jadwal.scheduled_at)}{jadwal.service_name ? ` · ${jadwal.service_name}` : ''}
      </Text>
      <PilihSlot muatSlot={() => Api.getServiceSlots(jadwal.service)} kunci={jadwal.service} kecuali={jadwal.scheduled_at}
        teksPenuh="Belum ada slot lain yang tersedia untuk dua minggu ke depan. Coba lagi besok."
        value={slot} onChange={(x) => { setSlot(x); setGalat(''); }} error={galat} muatKe={muatKe} />
      {catatan ? <InfoBox icon="info" text={catatan} /> : null}
      <Button title="Pindahkan" onPress={pindahkan} loading={proses} disabled={!slot} />
    </LembarBawah>
  );
}
