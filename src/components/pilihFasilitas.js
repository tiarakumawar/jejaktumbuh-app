// Kolom pemilih fasilitas: tekan kolom, lalu cari fasilitas (toleran salah ketik) di lembar yang muncul.
import React, { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, Text, View } from 'react-native';
import * as Api from '../services/ApiService';
import { pesanUntukPengguna } from '../utils/pesanError';
import { buatIndeks, cari } from '../utils/fuzzySearch';
import { JENIS, gayaJenis } from '../utils/fasilitas';
import { Icon } from './icons';
import { Button, C, Empty, ErrorBox, F, IconBox, Loading, SearchBar, s } from './ui';

// value: { id, name } atau null. onChange(fasilitas | null). bolehKosong: tampilkan pilihan "Tidak ada".
export function KolomFasilitas({ label, value, onChange, error, hint, bolehKosong = true, placeholder }) {
  const [buka, setBuka] = useState(false);
  return (
    <View style={{ marginBottom: 16 }}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <Pressable onPress={() => setBuka(true)} accessibilityRole="button"
        accessibilityLabel={`${label || 'Fasilitas'}: ${value?.name || 'belum dipilih'}`}
        style={({ pressed }) => [s.field, { height: undefined, minHeight: 52, paddingVertical: 14 },
          error && { borderColor: C.danger, borderWidth: 1.5 }, pressed && { opacity: 0.7 }]}>
        <Icon name="puskesmas" size={22} color={C.text} />
        {/* nama fasilitas panjang boleh 2 baris supaya tidak terpotong */}
        <Text style={[s.fieldInput, { height: undefined, lineHeight: 22, color: value?.name ? C.text : C.muted }]} numberOfLines={2}>
          {value?.name || placeholder || 'Pilih fasilitas'}
        </Text>
        <Icon name="chevron-right" size={18} color={C.muted} />
      </Pressable>
      {error ? <Text style={s.error}>{error}</Text> : hint ? <Text style={s.hint}>{hint}</Text> : null}
      {buka ? (
        <LembarFasilitas bolehKosong={bolehKosong} terpilih={value?.id}
          onTutup={() => setBuka(false)} onPilih={(f) => { onChange(f); setBuka(false); }} />
      ) : null}
    </View>
  );
}

export function LembarFasilitas({ onTutup, onPilih, bolehKosong, terpilih }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [kata, setKata] = useState('');

  const muat = React.useCallback(async () => {
    setError('');
    try {
      setData(await Api.getFacilities(''));
    } catch (e) {
      setError(pesanUntukPengguna(e));
    }
  }, []);
  React.useEffect(() => { muat(); }, [muat]);

  const indeks = useMemo(() => buatIndeks(data, (f) => [f.name, JENIS[f.type] || f.type, f.address], 3), [data]);
  const { hasil, koreksi } = useMemo(() => cari(indeks, kata.trim()), [indeks, kata]);

  let isi;
  if (error && !data) isi = <ErrorBox message={error} onRetry={muat} />;
  else if (!data) isi = <Loading />;
  else {
    isi = (
      <FlatList
        data={hasil}
        keyExtractor={(f) => f.id}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={koreksi ? (
          <Text style={[s.muted, { marginBottom: 10, marginLeft: 4 }]}>
            Menampilkan hasil untuk <Text style={{ fontFamily: F.semibold, color: C.text }}>{koreksi}</Text>
          </Text>
        ) : null}
        ListEmptyComponent={<Empty icon="map-pin" text={kata ? `Tidak ada fasilitas yang cocok dengan "${kata.trim()}".` : 'Belum ada data fasilitas.'} />}
        renderItem={({ item }) => {
          const g = gayaJenis(item.type);
          const aktif = item.id === terpilih;
          return (
            <Pressable onPress={() => onPilih({ id: item.id, name: item.name })}
              style={({ pressed }) => [s.row, {
                gap: 12, padding: 10, borderRadius: 18, marginBottom: 8,
                backgroundColor: aktif ? C.primaryLight : C.bg,
              }, pressed && { opacity: 0.8 }]}>
              <IconBox name={g.icon} tone={g.tone} size={42} iconSize={20} radius={14} />
              <View style={{ flex: 1 }}>
                <Text style={s.h3} numberOfLines={1}>{item.name}</Text>
                <Text style={s.small} numberOfLines={1}>{JENIS[item.type] || item.type} · {item.address}</Text>
              </View>
              {aktif ? <Icon name="check" size={20} color={C.green} /> : null}
            </Pressable>
          );
        }}
      />
    );
  }

  return (
    <Modal animationType="slide" transparent visible onRequestClose={onTutup}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(43,42,53,0.35)' }}>
        <View style={{ height: '85%', backgroundColor: C.white, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 20, paddingBottom: 28 }}>
          <View style={[s.row, { justifyContent: 'space-between', marginBottom: 12 }]}>
            <Text style={s.h2}>Pilih fasilitas</Text>
            <Pressable onPress={onTutup} hitSlop={10} accessibilityRole="button" accessibilityLabel="Tutup">
              <Icon name="x" size={24} color={C.text} />
            </Pressable>
          </View>
          <SearchBar placeholder="Cari puskesmas, posyandu, RS..." value={kata} onChangeText={setKata} style={{ marginBottom: 12 }} />
          <View style={{ flex: 1 }}>{isi}</View>
          {bolehKosong ? (
            <Button title="Tidak terdaftar di fasilitas mana pun" variant="secondary" onPress={() => onPilih(null)} style={{ marginTop: 8 }} />
          ) : null}
        </View>
      </View>
    </Modal>
  );
}
