import { NextResponse } from 'next/server';
import { cekAdmin } from '../../../../lib/adminAuth';
import { buatDb } from '../../../../lib/siswaAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const salah = (pesan, status = 400) => NextResponse.json({ pesan }, { status });
const tolak = () => salah('Kata sandi admin salah.', 401);

async function hitungTabel(db, nama) {
  const { count, error } = await db.from(nama).select('*', { count: 'exact', head: true });
  if (error) throw new Error(`${nama}: ${error.message}`);
  return count ?? 0;
}

// Menjumlahkan ukuran semua berkas di sebuah bucket (masuk ke sub-folder, maksimal 4 tingkat).
async function ukuranFolder(db, bucket, prefix = '', tingkat = 0) {
  let total = 0;
  let jumlah = 0;
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await db.storage.from(bucket).list(prefix, { limit: 1000, offset });
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) break;
    for (const f of data) {
      if (f.id === null || f.metadata == null) {
        if (tingkat < 4) {
          const sub = await ukuranFolder(db, bucket, prefix ? `${prefix}/${f.name}` : f.name, tingkat + 1);
          total += sub.total;
          jumlah += sub.jumlah;
        }
      } else {
        total += Number(f.metadata.size) || 0;
        jumlah += 1;
      }
    }
    if (data.length < 1000) break;
  }
  return { total, jumlah };
}

/* GET: waktu aktivitas terakhir (otomatis dan manual) */
export async function GET(request) {
  if (!cekAdmin(request)) return tolak();
  const db = buatDb();
  if (!db) return salah('Konfigurasi server belum lengkap.', 500);
  try {
    const { data, error } = await db.from('denyut').select('sumber, waktu, hasil');
    if (error) throw new Error(error.message);
    return NextResponse.json({ denyut: data || [], sekarang: new Date().toISOString(), cron_siap: !!process.env.CRON_SECRET });
  } catch (e) {
    return salah('Gagal membaca data: ' + e.message, 500);
  }
}

/* POST: { aksi: 'cek' } mencatat aktivitas dan menghitung isi tabel; { aksi: 'ukuran_gambar' } menghitung ukuran bucket gambar-soal */
export async function POST(request) {
  if (!cekAdmin(request)) return tolak();
  const db = buatDb();
  if (!db) return salah('Konfigurasi server belum lengkap.', 500);
  let body;
  try {
    body = await request.json();
  } catch {
    return salah('Permintaan tidak valid.');
  }

  try {
    if (body.aksi === 'cek') {
      const tabel = ['sekolah', 'students', 'soal', 'ujian', 'sesi_ujian', 'jawaban'];
      const jumlah = {};
      for (const t of tabel) jumlah[t] = await hitungTabel(db, t);
      const { error } = await db
        .from('denyut')
        .upsert({ sumber: 'manual', waktu: new Date().toISOString(), hasil: 'ok' });
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true, jumlah });
    }
    if (body.aksi === 'ukuran_gambar') {
      const { total, jumlah } = await ukuranFolder(db, 'gambar-soal');
      return NextResponse.json({ ok: true, berkas: jumlah, byte: total });
    }
    return salah('Aksi tidak dikenal.');
  } catch (e) {
    return salah('Terjadi kesalahan di server: ' + e.message, 500);
  }
}
