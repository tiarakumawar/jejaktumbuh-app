// Pembayaran simulasi untuk orang tua (Dokter ke Rumah dan konsultasi): pilih metode, konfirmasi, bayar.
// Tidak ada uang sungguhan dan tidak pernah meminta nomor kartu atau rekening.
import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { METODE_BAYAR } from '../utils/status';
import { rupiahKonsul as rupiah } from '../utils/konsulBayar';
import { Button, Card, Chip, F, InfoBox, s } from './ui';

// jumlah: rupiah (fee dari server). labelBiaya: misalnya "Biaya kunjungan" atau "Biaya konsultasi".
// onBayar(metode): dipanggil setelah orang tua mengonfirmasi.
export function BayarSimulasi({ jumlah, labelBiaya = 'Biaya', onBayar, proses, style }) {
  const [metode, setMetode] = useState('');
  const [err, setErr] = useState('');
  function bayar() {
    if (!metode) { setErr('Pilih metode pembayaran.'); return; }
    Alert.alert('Konfirmasi pembayaran (simulasi)',
      `Bayar ${rupiah(jumlah)} dengan ${METODE_BAYAR[metode]}? Ini hanya simulasi, tidak ada uang sungguhan.`, [
        { text: 'Batal', style: 'cancel' },
        { text: 'Bayar', onPress: () => onBayar(metode) },
      ]);
  }
  return (
    <Card style={[{ padding: 18 }, style]}>
      <Text style={s.h3}>Pembayaran</Text>
      <InfoBox tone="blue" style={{ marginTop: 12 }}
        text="SIMULASI: tidak ada uang sungguhan yang dipindahkan. Kamu tidak perlu dan tidak akan diminta memasukkan nomor kartu atau rekening." />
      <Text style={[s.body, { marginBottom: 10 }]}>{labelBiaya}: <Text style={{ fontFamily: F.bold }}>{rupiah(jumlah)}</Text></Text>
      <Text style={s.label}>Pilih metode</Text>
      <View style={{ gap: 8, marginBottom: 6 }}>
        {Object.entries(METODE_BAYAR).map(([k, v]) => (
          <Chip besar key={k} label={v} active={metode === k} onPress={() => { setMetode(k); setErr(''); }} style={{ alignSelf: 'stretch' }} />
        ))}
      </View>
      {err ? <Text style={s.error}>{err}</Text> : null}
      <Button title="Bayar (Simulasi)" onPress={bayar} loading={proses} style={{ marginTop: 12 }} />
    </Card>
  );
}
