import { useState, useEffect } from 'react'

const STORAGE_KEY = 'ternakku.pengaturan_alarm'
const LOG_KEY = 'ternakku.riwayat_alarm'

const defaultPengaturan = {
  pakanAktif: true,
  jamPakan: '07:00',
  obatAktif: false,
  frekuensiObat: 'harian', // 'harian' | 'mingguan'
  jamObat: '08:00',
  vaksinAktif: false,
  frekuensiVaksin: 'bulanan', // 'bulanan' | 'tahunan'
  jamVaksin: '09:00',
}

export function bacaPengaturanAlarm() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? { ...defaultPengaturan, ...JSON.parse(raw) } : defaultPengaturan
  } catch {
    return defaultPengaturan
  }
}

export function simpanPengaturanAlarm(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

function getHariIni() {
  return new Date().toISOString().slice(0, 10)
}

function getPeriodeKey(jenis, pengaturan) {
  const now = new Date()
  if (jenis === 'pakan') return `pakan-${getHariIni()}-${pengaturan.jamPakan}`
  if (jenis === 'obat') {
    if (pengaturan.frekuensiObat === 'mingguan') {
      const start = new Date(now.getFullYear(), 0, 1)
      const week = Math.ceil((((now - start) / 86400000) + start.getDay() + 1) / 7)
      return `obat-minggu-${now.getFullYear()}-${week}`
    }
    return `obat-${getHariIni()}`
  }
  if (jenis === 'vaksin') {
    if (pengaturan.frekuensiVaksin === 'tahunan') return `vaksin-${now.getFullYear()}`
    return `vaksin-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  }
  return ''
}

export default function NotifikasiManager({ bukaPengaturan, setBukaPengaturan }) {
  const [pengaturan, setPengaturan] = useState(bacaPengaturanAlarm)
  const [notifikasiAktif, setNotifikasiAktif] = useState([])

  // Cek jadwal setiap 15 detik, dan ulangi notifikasi pakan setiap 2 menit jika belum disubmit
  useEffect(() => {
    function cekJadwal() {
      const cfg = bacaPengaturanAlarm()
      const now = new Date()
      const jamSekarang = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      const selesaiMap = JSON.parse(localStorage.getItem(LOG_KEY) || '{}')
      const daftar = []

      if (cfg.pakanAktif && jamSekarang >= cfg.jamPakan) {
        const key = getPeriodeKey('pakan', cfg)
        if (!selesaiMap[key]) {
          daftar.push({
            id: 'pakan',
            key,
            judul: 'Waktunya Memberi Pakan Ternak!',
            pesan: `Jadwal makan pukul ${cfg.jamPakan}. Pengingat akan muncul setiap 2 menit hingga dikonfirmasi.`,
            tombol: 'Sudah Memberi Pakan',
            ikon: 'rice_bowl',
          })
        }
      }

      if (cfg.obatAktif && jamSekarang >= cfg.jamObat) {
        const key = getPeriodeKey('obat', cfg)
        if (!selesaiMap[key]) {
          daftar.push({
            id: 'obat',
            key,
            judul: 'Jadwal Pemberian Obat Ternak',
            pesan: `Jadwal obat (${cfg.frekuensiObat === 'mingguan' ? 'Mingguan' : 'Harian'}) pukul ${cfg.jamObat}.`,
            tombol: 'Sudah Memberi Obat',
            ikon: 'medication',
          })
        }
      }

      if (cfg.vaksinAktif && jamSekarang >= cfg.jamVaksin) {
        const key = getPeriodeKey('vaksin', cfg)
        if (!selesaiMap[key]) {
          daftar.push({
            id: 'vaksin',
            key,
            judul: 'Jadwal Vaksinasi Ternak',
            pesan: `Jadwal vaksin (${cfg.frekuensiVaksin === 'tahunan' ? 'Tahunan' : 'Bulanan'}) pukul ${cfg.jamVaksin}.`,
            tombol: 'Sudah Vaksin',
            ikon: 'vaccines',
          })
        }
      }

      setNotifikasiAktif(daftar)
    }

    cekJadwal()
    const intervalCek = setInterval(cekJadwal, 15000)
    // Alarm pengingat ulang setiap 2 menit (120.000 ms) jika belum disubmit
    const intervalUlang = setInterval(cekJadwal, 120000)
    return () => {
      clearInterval(intervalCek)
      clearInterval(intervalUlang)
    }
  }, [bukaPengaturan])

  function konfirmasiSelesai(item) {
    const selesaiMap = JSON.parse(localStorage.getItem(LOG_KEY) || '{}')
    selesaiMap[item.key] = new Date().toISOString()
    localStorage.setItem(LOG_KEY, JSON.stringify(selesaiMap))
    setNotifikasiAktif(prev => prev.filter(n => n.id !== item.id))
  }

  function simpanForm(e) {
    e.preventDefault()
    simpanPengaturanAlarm(pengaturan)
    setNotifikasiAktif(prev =>
      prev.filter(item =>
        (item.id === 'pakan' && pengaturan.pakanAktif) ||
        (item.id === 'obat' && pengaturan.obatAktif) ||
        (item.id === 'vaksin' && pengaturan.vaksinAktif)
      )
    )
    setBukaPengaturan(false)
  }

  return (
    <>
      {/* Layar Penuh Alarm seperti Alarm HP jika ada alarm aktif */}
      {notifikasiAktif.length > 0 && (
        <div className="fixed inset-0 z-[90] bg-[#0F3B1E]/95 backdrop-blur-md flex items-center justify-center p-4 sm:p-6">
          <div className="max-w-md w-full rounded-3xl bg-white p-6 sm:p-8 shadow-2xl text-center space-y-5">
            <div className="w-20 h-20 mx-auto rounded-full bg-primary-fixed text-primary flex items-center justify-center animate-bounce">
              <span className="material-symbols-outlined text-[42px]">{notifikasiAktif[0].ikon}</span>
            </div>
            <div className="space-y-2">
              <span className="inline-block px-3 py-1 rounded-full bg-tertiary-fixed/60 text-tertiary font-label-sm text-label-sm font-bold uppercase tracking-wider">
                Pengingat Alarm TernakKu
              </span>
              <h2 className="font-headline-md text-headline-md sm:font-headline-lg sm:text-headline-lg font-bold text-on-surface">
                {notifikasiAktif[0].judul}
              </h2>
              <p className="font-body-md text-body-md text-on-surface-variant">
                {notifikasiAktif[0].pesan}
              </p>
            </div>
            <button
              type="button"
              onClick={() => konfirmasiSelesai(notifikasiAktif[0])}
              className="w-full py-4 px-6 rounded-2xl bg-primary text-on-primary font-label-lg text-label-lg font-bold hover:brightness-105 active:scale-[0.99] transition-all shadow-lg cursor-pointer flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[22px]">alarm_off</span>
              <span>Matikan Alarm ({notifikasiAktif[0].tombol})</span>
            </button>
          </div>
        </div>
      )}

      {/* Modal Pengaturan Alarm & Notifikasi */}
      {bukaPengaturan && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-on-surface/40 p-4"
          onMouseDown={e => { if (e.target === e.currentTarget) setBukaPengaturan(false) }}
        >
          <section className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl bg-surface-container-lowest p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <h2 className="font-headline-md text-headline-md text-on-surface">Pengaturan Alarm & Notifikasi</h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">Atur jadwal pakan (ulang tiap 2 menit), obat, dan vaksin.</p>
              </div>
              <button type="button" onClick={() => setBukaPengaturan(false)} className="p-2 rounded-xl hover:bg-surface-container cursor-pointer">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={simpanForm} className="space-y-5">
              {/* Pakan */}
              <div className="p-4 rounded-2xl bg-surface-container-low space-y-3">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="font-label-lg text-label-lg text-on-surface">Alarm Pemberian Pakan</span>
                  <input type="checkbox" checked={pengaturan.pakanAktif} onChange={e => setPengaturan({ ...pengaturan, pakanAktif: e.target.checked })} className="w-5 h-5 accent-primary" />
                </label>
                <div className="flex items-center gap-3">
                  <span className="font-body-sm text-body-sm text-on-surface-variant">Jam Pakan:</span>
                  <input type="time" value={pengaturan.jamPakan} onChange={e => setPengaturan({ ...pengaturan, jamPakan: e.target.value })} className="h-10 px-3 rounded-xl bg-surface font-body-md text-body-md" />
                </div>
              </div>

              {/* Obat */}
              <div className="p-4 rounded-2xl bg-surface-container-low space-y-3">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="font-label-lg text-label-lg text-on-surface">Jadwal Pemberian Obat</span>
                  <input type="checkbox" checked={pengaturan.obatAktif} onChange={e => setPengaturan({ ...pengaturan, obatAktif: e.target.checked })} className="w-5 h-5 accent-primary" />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <select value={pengaturan.frekuensiObat} onChange={e => setPengaturan({ ...pengaturan, frekuensiObat: e.target.value })} className="h-10 px-3 rounded-xl bg-surface font-body-sm text-body-sm">
                    <option value="harian">Setiap Hari</option>
                    <option value="mingguan">Seminggu Sekali</option>
                  </select>
                  <input type="time" value={pengaturan.jamObat} onChange={e => setPengaturan({ ...pengaturan, jamObat: e.target.value })} className="h-10 px-3 rounded-xl bg-surface font-body-md text-body-md" />
                </div>
              </div>

              {/* Vaksin */}
              <div className="p-4 rounded-2xl bg-surface-container-low space-y-3">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="font-label-lg text-label-lg text-on-surface">Jadwal Vaksinasi</span>
                  <input type="checkbox" checked={pengaturan.vaksinAktif} onChange={e => setPengaturan({ ...pengaturan, vaksinAktif: e.target.checked })} className="w-5 h-5 accent-primary" />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <select value={pengaturan.frekuensiVaksin} onChange={e => setPengaturan({ ...pengaturan, frekuensiVaksin: e.target.value })} className="h-10 px-3 rounded-xl bg-surface font-body-sm text-body-sm">
                    <option value="bulanan">Setiap Bulan</option>
                    <option value="tahunan">Setiap Tahun</option>
                  </select>
                  <input type="time" value={pengaturan.jamVaksin} onChange={e => setPengaturan({ ...pengaturan, jamVaksin: e.target.value })} className="h-10 px-3 rounded-xl bg-surface font-body-md text-body-md" />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setBukaPengaturan(false)} className="px-4 py-2.5 rounded-xl font-label-md text-label-md text-on-surface-variant hover:bg-surface-container cursor-pointer">Batal</button>
                <button type="submit" className="px-5 py-2.5 rounded-xl bg-primary text-on-primary font-label-md text-label-md cursor-pointer">Simpan Pengaturan</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  )
}
