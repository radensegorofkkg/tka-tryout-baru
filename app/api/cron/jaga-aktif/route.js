import { NextResponse } from 'next/server';
import { buatDb } from '../../../../lib/siswaAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Dipanggil otomatis oleh Vercel Cron sekali sehari (lihat vercel.json). Tujuannya hanya menjaga
// proyek Supabase paket gratis tidak tertidur karena tidak ada aktivitas.
export async function GET(request) {
  const rahasia = process.env.CRON_SECRET;
  if (!rahasia) return NextResponse.json({ pesan: 'CRON_SECRET belum diisi di Vercel.' }, { status: 500 });
  if (request.headers.get('authorization') !== `Bearer ${rahasia}`) {
    return NextResponse.json({ pesan: 'Tidak diizinkan.' }, { status: 401 });
  }
  const db = buatDb();
  if (!db) return NextResponse.json({ pesan: 'Konfigurasi server belum lengkap.' }, { status: 500 });

  try {
    const { count, error: ec } = await db.from('sekolah').select('*', { count: 'exact', head: true });
    if (ec) throw new Error(ec.message);
    const { error } = await db
      .from('denyut')
      .upsert({ sumber: 'cron', waktu: new Date().toISOString(), hasil: `ok, ${count} sekolah` });
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true, sekolah: count });
  } catch (e) {
    return NextResponse.json({ pesan: 'Gagal: ' + e.message }, { status: 500 });
  }
}
