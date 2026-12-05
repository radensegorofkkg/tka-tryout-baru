// Jadwal mulai ujian otomatis. Dipanggil oleh route siswa setiap kali ada yang mengecek status saat
// tidak ada ujian aktif (ruang tunggu mengecek tiap 15–20 detik), jadi ujian aktif sekitar 20 detik
// setelah jam jadwal, tanpa layanan tambahan.

// Jadwal yang terlewat lebih dari ini tidak diaktifkan lagi (supaya ujian lama tidak tiba-tiba aktif
// setelah ujian lain selesai). Admin tetap bisa mengaktifkannya manual.
export const TOLERANSI_MENIT = 60;

export async function periksaJadwal(db) {
  const sekarang = Date.now();
  const hasil = { diaktifkan: false, berikutnya: null, sekarang: new Date(sekarang).toISOString() };
  try {
    const { data, error } = await db
      .from('ujian')
      .select('id, jadwal_mulai')
      .not('jadwal_mulai', 'is', null)
      .neq('status', 'aktif')
      .gte('jadwal_mulai', new Date(sekarang - TOLERANSI_MENIT * 60000).toISOString())
      .order('jadwal_mulai', { ascending: true })
      .limit(1);
    if (error) throw new Error(error.message);
    const j = data && data[0];
    if (!j) return hasil;
    if (new Date(j.jadwal_mulai).getTime() > sekarang) return { ...hasil, berikutnya: j.jadwal_mulai };

    // Waktunya tiba. Pembaruan bersyarat: hanya satu permintaan yang berhasil, dan gagal bila ada ujian lain yang aktif.
    const { data: ok, error: eu } = await db
      .from('ujian')
      .update({ status: 'aktif', jadwal_mulai: null })
      .eq('id', j.id)
      .neq('status', 'aktif')
      .not('jadwal_mulai', 'is', null)
      .select('id');
    if (eu) return hasil; // mis. 23505: masih ada ujian lain yang aktif
    return { ...hasil, diaktifkan: !!(ok && ok.length) };
  } catch {
    return hasil; // jadwal bermasalah tidak boleh mengganggu siswa
  }
}
