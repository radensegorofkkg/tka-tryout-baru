'use client';
import { useState } from 'react';

const mini = (warna, mati) => ({
  backgroundColor: mati ? '#a0aec0' : warna, color: '#fff', border: 'none', padding: '6px 12px',
  borderRadius: '6px', cursor: mati ? 'not-allowed' : 'pointer', fontWeight: 'bold', fontSize: '13px', marginRight: '6px',
});

// Isian datetime-local dianggap waktu WIB (UTC+7), apa pun zona waktu perangkat admin.
const keIso = (nilai) => new Date(`${nilai}:00+07:00`).toISOString();
const dariIso = (iso) => (iso ? new Date(iso).toLocaleString('sv-SE', { timeZone: 'Asia/Jakarta' }).slice(0, 16).replace(' ', 'T') : '');

export default function JadwalUjian({ ujian, sibuk, onSimpan, onHapus }) {
  const [nilai, setNilai] = useState(dariIso(ujian.jadwal_mulai));
  const bisa = !sibuk && nilai.length === 16;

  return (
    <div style={{ border: '1px solid #e2e8f0', borderTop: 'none', borderRadius: '0 0 8px 8px', padding: '12px 16px', backgroundColor: '#ebf8ff' }}>
      <div style={{ fontSize: '14px', marginBottom: '8px' }}>
        <b>Jadwal mulai otomatis "{ujian.nama}"</b> (waktu WIB)
      </div>
      <input
        type="datetime-local"
        value={nilai}
        onChange={(e) => setNilai(e.target.value)}
        style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #cbd5e0', fontSize: '14px', marginRight: '8px' }}
      />
      <button onClick={() => onSimpan(keIso(nilai))} disabled={!bisa} style={mini('#38a169', !bisa)}>Simpan jadwal</button>
      {ujian.jadwal_mulai && <button onClick={onHapus} disabled={sibuk} style={mini('#e53e3e', sibuk)}>Hapus jadwal</button>}
      <p style={{ fontSize: '12px', color: '#4a5568', margin: '8px 0 0', lineHeight: 1.6 }}>
        Saat jam itu tiba, ujian aktif sendiri sekitar 20 detik kemudian (dipicu oleh siswa yang menunggu atau halaman admin). Siswa melihat hitung mundur di ruang tunggu.
        Jika masih ada ujian lain yang aktif, ujian ini tidak diaktifkan, dan jadwal yang terlewat lebih dari 60 menit dibatalkan. Menekan Aktifkan manual juga menghapus jadwal.
        Penutupan tetap manual (tombol Selesai).
      </p>
    </div>
  );
}
