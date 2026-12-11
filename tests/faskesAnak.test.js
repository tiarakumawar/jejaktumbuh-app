// Tes penghubungan anak ke faskes (kontrak 1.4.2). Jalankan: npm test
import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import * as Api from '../src/services/ApiService.js';

const fetchAsli = globalThis.fetch;
afterEach(() => { globalThis.fetch = fetchAsli; });
function rekam() {
  const log = [];
  globalThis.fetch = async (url, init) => {
    log.push({ url, method: init.method, body: init.body ? JSON.parse(init.body) : undefined });
    return new Response(JSON.stringify({ id: 'x1' }), { status: 200 });
  };
  return log;
}

// Bug yang direproduksi di staging: POST /children dengan facility_id dan PATCH yang mengubah facility_id dibalas 403
test('tambah dan ubah anak tidak pernah mengirim facility_id ke /children', async () => {
  const log = rekam();
  await Api.createChild('t', { name: 'UJI', birthDate: '2023-01-10', sex: 'L', facilityId: 'fspkmdago000001' });
  await Api.updateChild('t', 'a1', { name: 'UJI', birthDate: '2023-01-10', sex: 'L', facilityId: '' });
  for (const r of log) {
    assert.match(r.url, /\/children/);
    assert.equal('facility_id' in r.body, false, `${r.method} mengirim facility_id`);
  }
});

test('pengajuan, pembatalan, penerimaan, dan penolakan lewat /facility-links', async () => {
  const log = rekam();
  await Api.ajukanHubungFaskes('t', { childId: 'a1', facilityId: 'fspkmdago000001' });
  await Api.ubahHubungFaskes('t', 'l1', { status: 'dibatalkan' });
  await Api.ubahHubungFaskes('t', 'l1', { status: 'ditolak', alasan: 'Di luar wilayah' });
  await Api.getFacilityLinks('t', { status: 'menunggu' });
  assert.deepEqual(log[0], { url: log[0].url, method: 'POST', body: { child: 'a1', facility_id: 'fspkmdago000001' } });
  assert.match(log[0].url, /\/facility-links$/);
  assert.deepEqual(log[1].body, { status: 'dibatalkan' });
  assert.deepEqual(log[2].body, { status: 'ditolak', alasan: 'Di luar wilayah' });
  assert.match(decodeURIComponent(log[3].url), /status='menunggu'/);
});

import { keadaanFaskes } from '../src/utils/faskesAnak.js';
const L = (id, status, fid, created, extra = {}) => ({ id, child: 'a1', status, facility_id: fid, facility_name: `F ${fid}`, created, ...extra });

test('keadaan faskes: belum, menunggu, terhubung, pindah menunggu, dan ditolak', () => {
  assert.equal(keadaanFaskes({ id: 'a1' }, []).keadaan, 'belum');
  const tunggu = keadaanFaskes({ id: 'a1' }, [L('l1', 'menunggu', 'f1', '2026-12-10')]);
  assert.equal(tunggu.keadaan, 'menunggu');
  assert.deepEqual(tunggu.menunggu, { id: 'f1', name: 'F f1', linkId: 'l1' });

  const anak = { id: 'a1', facility_id: 'f1', facility_name: 'Puskesmas Satu' };
  const hubung = keadaanFaskes(anak, [L('l1', 'diterima', 'f1', '2026-12-09')]);
  assert.equal(hubung.keadaan, 'terhubung');
  assert.deepEqual(hubung.terhubung, { id: 'f1', name: 'Puskesmas Satu', linkId: 'l1' });

  // Hubungan lama tetap berlaku selama pengajuan baru menunggu
  const pindah = keadaanFaskes(anak, [L('l1', 'diterima', 'f1', '2026-12-09'), L('l2', 'menunggu', 'f2', '2026-12-10')]);
  assert.equal(pindah.keadaan, 'terhubung_menunggu');
  assert.equal(pindah.terhubung.id, 'f1');
  assert.equal(pindah.menunggu.id, 'f2');

  const tolak = keadaanFaskes({ id: 'a1' }, [L('l1', 'ditolak', 'f1', '2026-12-10', { alasan: 'Di luar wilayah' })]);
  assert.equal(tolak.keadaan, 'ditolak');
  assert.equal(tolak.ditolak.alasan, 'Di luar wilayah');
});

test('pengajuan anak lain, yang dibatalkan, dan yang dilepas tidak dihitung', () => {
  const k = keadaanFaskes({ id: 'a1' }, [
    { ...L('l9', 'menunggu', 'f9', '2026-12-11'), child: 'a2' },
    L('l1', 'dibatalkan', 'f1', '2026-12-10'),
    L('l0', 'dilepas', 'f0', '2026-12-01'),
  ]);
  assert.equal(k.keadaan, 'belum');
  // Ditolak lama yang sudah disusul pengajuan baru tidak ditampilkan lagi
  const baru = keadaanFaskes({ id: 'a1' }, [L('l1', 'ditolak', 'f1', '2026-12-09'), L('l2', 'menunggu', 'f2', '2026-12-10')]);
  assert.equal(baru.keadaan, 'menunggu');
  assert.equal(baru.ditolak, null);
});
