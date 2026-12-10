// Kolom tanggal dan jam: tekan kolom, lalu pilih di kalender atau pemilih jam (tidak diketik manual).
// Android memakai dialog bawaan (DateTimePickerAndroid), iOS memakai lembar bawah berisi pemilih.
// Keduanya tersedia di Expo Go. Nilai berupa Date waktu lokal; ubah ke UTC lewat src/utils/waktu.js.
import React, { useState } from 'react';
import { Modal, Platform, Pressable, Text, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Icon } from './icons';
import { Button, C, F, s } from './ui';
import { formatJam, formatTanggal } from '../utils/waktu';

// mode: 'date' atau 'time'. minimumDate dan maximumDate hanya berlaku untuk mode 'date'.
export function KolomWaktu({
  label, value, onChange, mode = 'date', minimumDate, maximumDate, error, hint, placeholder, style, disabled,
}) {
  const [bukaIos, setBukaIos] = useState(false);
  const [sementara, setSementara] = useState(null);
  const awal = value || (mode === 'date' ? clamp(new Date(), minimumDate, maximumDate) : jamBulat());
  const teks = value ? (mode === 'date' ? formatTanggal(value) : formatJam(value)) : '';

  function buka() {
    if (disabled) return;
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: awal,
        mode,
        is24Hour: true,
        minimumDate: mode === 'date' ? minimumDate : undefined,
        maximumDate: mode === 'date' ? maximumDate : undefined,
        onChange: (event, d) => {
          if (event.type === 'set' && d) onChange(d);
        },
      });
      return;
    }
    setSementara(awal);
    setBukaIos(true);
  }

  return (
    <View style={[{ marginBottom: 16 }, style]}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <Pressable onPress={buka} disabled={disabled} accessibilityRole="button"
        accessibilityLabel={`${label || (mode === 'date' ? 'Tanggal' : 'Jam')}: ${teks || 'belum dipilih'}`}
        style={({ pressed }) => [s.field, error && { borderColor: C.danger, borderWidth: 1.5 }, (pressed || disabled) && { opacity: 0.7 }]}>
        <Icon name={mode === 'date' ? 'calendar' : 'clock'} size={22} color={C.text} />
        <Text style={[s.fieldInput, { textAlignVertical: 'center', lineHeight: 52, color: teks ? C.text : C.muted }]} numberOfLines={1}>
          {teks || placeholder || (mode === 'date' ? 'Pilih tanggal' : 'Pilih jam')}
        </Text>
        <Icon name="chevron-right" size={18} color={C.muted} />
      </Pressable>
      {error ? <Text style={s.error}>{error}</Text> : hint ? <Text style={s.hint}>{hint}</Text> : null}

      {Platform.OS !== 'android' && bukaIos ? (
        <Modal transparent animationType="slide" visible onRequestClose={() => setBukaIos(false)}>
          <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(43,42,53,0.35)' }}>
            <View style={{ backgroundColor: C.white, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 20, paddingBottom: 36 }}>
              <Text style={[s.h3, { marginBottom: 8 }]}>{mode === 'date' ? 'Pilih tanggal' : 'Pilih jam'}</Text>
              <DateTimePicker
                value={sementara || awal}
                mode={mode}
                display={mode === 'date' ? 'inline' : 'spinner'}
                locale="id-ID"
                is24Hour
                themeVariant="light"
                accentColor={C.primaryDark}
                minimumDate={mode === 'date' ? minimumDate : undefined}
                maximumDate={mode === 'date' ? maximumDate : undefined}
                onChange={(_, d) => { if (d) setSementara(d); }}
              />
              <View style={[s.row, { gap: 12, marginTop: 12 }]}>
                <Button title="Batal" variant="secondary" onPress={() => setBukaIos(false)} style={{ flex: 1 }} />
                <Button title="Pilih" style={{ flex: 1 }} onPress={() => {
                  onChange(sementara || awal);
                  setBukaIos(false);
                }} />
              </View>
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

// Jam bawaan: kelipatan 30 menit berikutnya
function jamBulat() {
  const d = new Date();
  d.setSeconds(0, 0);
  d.setMinutes(d.getMinutes() < 30 ? 30 : 60);
  return d;
}

function clamp(d, min, max) {
  if (min && d < min) return min;
  if (max && d > max) return max;
  return d;
}

// Teks kecil di bawah kolom tanggal + jam, contoh "Senin, 15 Desember 2026, 09.00"
export function RingkasanWaktu({ teks }) {
  if (!teks) return null;
  return (
    <Text style={{ fontFamily: F.semibold, fontSize: 13, color: C.text, marginTop: -6, marginBottom: 16, marginLeft: 4 }}>{teks}</Text>
  );
}
