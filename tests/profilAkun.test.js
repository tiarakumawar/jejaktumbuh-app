// Tes kartu profil Akun (warna inisial anak) dan pose jerapah di kartu anak.
// Jalankan: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kontras, warnaInisial } from '../src/utils/profil.js';
import { TEMA } from '../src/utils/temaAnak.js';
import { poseUntukStatus } from '../src/utils/poseMaskot.js';

test('inisial di lingkaran warna penuh tiap tema memilih warna teks dengan kontras terbaik (teks besar, minimal 3:1)', () => {
  for (const t of TEMA) {
    const w = warnaInisial(t.cincin);
    const lain = w === '#FFFFFF' ? '#2B2A35' : '#FFFFFF';
    assert.ok(kontras(t.cincin, w) >= kontras(t.cincin, lain), t.kode);
    assert.ok(kontras(t.cincin, w) >= 3, `${t.kode}: ${kontras(t.cincin, w).toFixed(2)}`);
  }
});

// maskotPose.js meng-import './aset' tanpa ekstensi (gaya Metro), jadi dicek dari teks sumbernya
test('kartu anak memakai jerapah lama (persegi 100x100) untuk semua pose status gizi; jerapah duduk sudah dihapus', () => {
  const src = readFileSync(new URL('../src/components/maskotPose.js', import.meta.url), 'utf8');
  const kunci = /export const POSE_STATUS = \{([^}]*)\}/.exec(src)[1].split(',').map((x) => x.split(':')[0].trim()).filter(Boolean);
  const dipakai = new Set([null, { status_bb_u: 'berat badan normal' }, { status_bb_u: 'berat badan kurang' }].map(poseUntukStatus));
  for (const p of dipakai) assert.ok(kunci.includes(p), p);
  assert.ok(kunci.includes('ceria_polos'));
  assert.doesNotMatch(src, /DUDUK|viewBox="0 0 100 112"/);
});
