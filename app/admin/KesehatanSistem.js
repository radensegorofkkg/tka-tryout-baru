'use client';
import { useEffect, useState } from 'react';

const tombol = (warna, mati) => ({
  backgroundColor: mati ? '#a0aec0' : warna, color: '#fff', border: 'none', padding: '8px 14px',
  borderRadius: '6px', cursor: mati ? 'not-allowed' : 'pointer', fontWeight: 'bold', fontSize: '13px', marginRight: '8px',
});
const kotak = { border: '1px solid #e2e8f0', borderRadius: '8px', padding: '14px 16px', marginBottom: '14px', backgroundColor: '#fff' };
const wib = (iso) => (iso ? new Date(iso).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'medium' }) + ' WIB' : '-');
const NAMA = { sekolah: 'Sekolah', students: 'Siswa', soal: 'Soal', ujian: 'Ujian', sesi_ujian: 'Sesi ujian', jawaban: 'Jawaban' };

export default function KesehatanSistem({ sandi, onKeluar }) {
  const [data, setData] = useState(null);
  const [galat, setGalat] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const [hasilCek, setHasilCek] = useState(null);
  const [ukuran, setUkuran] = useState(null);

  const panggil = async (metode, body) => {
    const headers = { 'x-admin-password': sandi };
    if (body) headers['Content-Type'] = 'application/json';
    const res = await fetch('/api/admin/kesehatan', { method: metode, headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
    let json = {};
    try { json = await res.json(); } catch { /* bukan JSON */ }
    if (res.status === 401) { onKeluar(); return null; }
    return { res, json };
  };

  const muat = async () => {
    try {
      const r = await panggil('GET');
      if (!r) return;
      if (!r.res.ok) { setGalat(r.json.pesan || 'Gagal memuat.'); return; }
      setGalat('');
      setData(r.json);
    } catch {
      setGalat('Tidak bisa menghubungi server.');
    }
  };

  useEffect(() => { muat(); }, []);

  const jalankan = async (aksi) => {
    setGalat(''); setSibuk(true);
    try {
      const r = await panggil('POST', { aksi });
      if (!r) return;
      if (!r.res.ok) { setGalat(r.json.pesan || 'Terjadi kesalahan.'); return; }
      if (aksi === 'cek') { setHasilCek(r.json.jumlah); await muat(); }
      if (aksi === 'ukuran_gambar') setUkuran(r.json);
    } catch {
      setGalat('Tidak bisa menghubungi server. Coba lagi.');
    } finally {
      setSibuk(false);
    }
  };

  if (!data) return <div style={{ fontSize: '14px', color: galat ? '#c53030' : '#718096' }}>{galat || 'Memuat…'}</div>;

  const cron = data.denyut.find((d) => d.sumber === 'cron');
  const manual = data.denyut.find((d) => d.sumber === 'manual');
  const umurCronJam = cron ? (new Date(data.sekarang) - new Date(cron.waktu)) / 3600000 : null;
  const cronSehat = umurCronJam !== null && umurCronJam < 36;

  return (
    <div>
      {galat && <div style={{ color: '#c53030', fontSize: '14px', marginBottom: '10px' }}>{galat}</div>}

      <div style={kotak}>
        <div style={{ fontWeight: 'bold', marginBottom: '6px' }}>Penjaga agar Supabase tidak tertidur</div>
        <div style={{ fontSize: '14px', lineHeight: 1.7 }}>
          Aktivitas otomatis terakhir (harian):{' '}
          <b style={{ color: cronSehat ? '#276749' : '#c53030' }}>{cron ? wib(cron.waktu) : 'belum pernah'}</b>
          {cron && !cronSehat && ' — sudah lebih dari 36 jam, periksa pengaturan Cron di Vercel'}
          <br />
          Cek manual terakhir: <b>{manual ? wib(manual.waktu) : 'belum pernah'}</b>
        </div>
        {!data.cron_siap && (
          <div style={{ fontSize: '13px', color: '#c53030', marginTop: '6px' }}>
            Variabel CRON_SECRET belum diisi di Vercel, jadi aktivitas otomatis belum bisa berjalan.
          </div>
        )}
        <div style={{ marginTop: '10px' }}>
          <button onClick={() => jalankan('cek')} disabled={sibuk} style={tombol('#2b6cb0', sibuk)}>Cek koneksi sekarang</button>
        </div>
        {hasilCek && (
          <div style={{ marginTop: '10px', fontSize: '14px' }}>
            Terhubung. Isi database: {Object.keys(hasilCek).map((k) => `${NAMA[k] || k} ${hasilCek[k]}`).join(' · ')}
          </div>
        )}
      </div>

      <div style={kotak}>
        <div style={{ fontWeight: 'bold', marginBottom: '6px' }}>Ukuran gambar soal</div>
        <div style={{ fontSize: '13px', color: '#718096', marginBottom: '8px' }}>Menjumlahkan semua gambar di penyimpanan (batas paket gratis 1 GB). Gambar yang besar menambah penggunaan egress.</div>
        <button onClick={() => jalankan('ukuran_gambar')} disabled={sibuk} style={tombol('#805ad5', sibuk)}>Hitung ukuran gambar</button>
        {ukuran && (
          <div style={{ marginTop: '10px', fontSize: '14px' }}>
            {ukuran.berkas} berkas · <b>{(ukuran.byte / 1048576).toFixed(2)} MB</b>
            {ukuran.berkas > 0 && ` · rata-rata ${(ukuran.byte / ukuran.berkas / 1024).toFixed(0)} KB per gambar`}
          </div>
        )}
      </div>
    </div>
  );
}
