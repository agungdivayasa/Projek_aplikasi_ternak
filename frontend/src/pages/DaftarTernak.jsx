import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Layout from '../components/Layout'
import { komoditas as daftarKomoditas } from '../data/komoditas'
import { apiRequest, getToken, isAdmin } from '../api'

const perHalaman = 5
const jumlah = daftar => daftar.reduce((a, t) => a + (t.jumlah || 0), 0)

function mapItem(item) {
  const sp = (item.species || '').toLowerCase()
  const kom = sp ? sp.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') : 'Lainnya'
  let st = 'Sehat'
  if ((item.status || '').toLowerCase() === 'sold') st = 'Terjual'
  else if ((item.healthStatus || '').toLowerCase() === 'sakit') st = 'Sakit'
  return {
    id: item._id,
    kode: item.code || '-',
    komoditas: kom,
    ras: item.breed || item.name || '-',
    jumlah: Number(item.quantity) || 1,
    status: st,
    isPosted: Boolean(item.isPosted),
    sellingPrice: Number(item.sellingPrice) || 0,
    photos: Array.isArray(item.photos) ? item.photos : [],
    postDescription: item.postDescription || '',
  }
}

const kelasStatus = {
  Sehat: { badge: 'bg-primary-fixed/40 text-primary', titik: 'bg-primary' },
  Sakit: { badge: 'bg-tertiary-fixed/60 text-tertiary', titik: 'bg-tertiary' },
  Terjual: { badge: 'bg-surface-container text-on-surface-variant', titik: 'bg-outline' },
}

const kelasPilihan =
  'w-full h-12 px-3.5 pr-8 rounded-xl bg-surface-container-low font-body-sm text-body-sm text-on-surface outline-none appearance-none cursor-pointer focus:bg-surface transition-all'

export default function DaftarTernak() {
  const pindah = useNavigate()
  const [daftar, setDaftar] = useState([])
  const [komoditas, setKomoditas] = useState('Semua')
  const [status, setStatus] = useState('Semua')
  const [cari, setCari] = useState('')
  const [halaman, setHalaman] = useState(1)
  const [hapus, setHapus] = useState(null) // data yang akan dihapus
  const [modalPosting, setModalPosting] = useState(null)
  const [hargaPost, setHargaPost] = useState('')
  const [deskripsiPost, setDeskripsiPost] = useState('')
  const [fotoPost, setFotoPost] = useState([])
  const [memuatPost, setMemuatPost] = useState(false)
  const adminAktif = isAdmin()

  useEffect(() => {
    if (!getToken()) {
      pindah('/login')
      return
    }
    apiRequest('/livestock?limit=100')
      .then(res => {
        const items = Array.isArray(res.data) ? res.data.map(mapItem) : []
        setDaftar(items)
      })
      .catch(() => setDaftar([]))
  }, [pindah])

  const hasil = daftar.filter(t =>
    (t.kode + ' ' + t.ras + ' ' + t.komoditas).toLowerCase().includes(cari.toLowerCase()) &&
    (komoditas === 'Semua' || t.komoditas === komoditas) &&
    (status === 'Semua' ? t.status !== 'Terjual' : t.status === status)
  )

  const totalHalaman = Math.max(1, Math.ceil(hasil.length / perHalaman))
  const halamanAktif = Math.min(halaman, totalHalaman)
  const awal = (halamanAktif - 1) * perHalaman
  const tampil = hasil.slice(awal, awal + perHalaman)

  function ubah(setter) {
    return nilai => {
      setter(nilai)
      setHalaman(1)
    }
  }

  async function konfirmasiHapus() {
    try {
      await apiRequest(`/livestock/${hapus.id}`, { method: 'DELETE' })
      setDaftar(daftar.filter(t => t.id !== hapus.id))
    } catch (err) {
      alert(err.message || 'Gagal menghapus data')
    } finally {
      setHapus(null)
    }
  }

  function bukaDialogPosting(t) {
    setModalPosting(t)
    setHargaPost(t.sellingPrice ? String(t.sellingPrice) : '')
    setDeskripsiPost(t.postDescription || '')
    setFotoPost(t.photos || [])
  }

  function pilihFotoPosting(e) {
    const files = Array.from(e.target.files || [])
    files.forEach(file => {
      const reader = new FileReader()
      reader.onload = () => {
        setFotoPost(prev => [...prev, String(reader.result || '')])
      }
      reader.readAsDataURL(file)
    })
  }

  async function simpanPosting(e) {
    e.preventDefault()
    if (!modalPosting) return
    setMemuatPost(true)
    try {
      const res = await apiRequest(`/livestock/${modalPosting.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          isPosted: true,
          sellingPrice: Number(hargaPost) || 0,
          postDescription: deskripsiPost.trim(),
          photos: fotoPost,
        }),
      })
      setDaftar(daftar.map(item => item.id === modalPosting.id ? mapItem(res.data) : item))
      setModalPosting(null)
    } catch (err) {
      alert(err.message || 'Gagal memposting ternak')
    } finally {
      setMemuatPost(false)
    }
  }

  async function batalPosting(t) {
    try {
      const res = await apiRequest(`/livestock/${t.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isPosted: false }),
      })
      setDaftar(daftar.map(item => item.id === t.id ? mapItem(res.data) : item))
    } catch (err) {
      alert(err.message || 'Gagal membatalkan posting')
    }
  }

  const ternakAktif = daftar.filter(t => t.status !== 'Terjual')
  const kartu = [
    { judul: 'Total Populasi', targetStatus: 'Semua', nilai: jumlah(ternakAktif), ikon: 'pets', latar: 'bg-surface-container text-primary', kelas: 'text-on-surface' },
    { judul: 'Sehat', targetStatus: 'Sehat', nilai: jumlah(daftar.filter(t => t.status === 'Sehat')), ikon: 'favorite', latar: 'bg-primary-fixed/50 text-primary', kelas: 'text-primary' },
    { judul: 'Perlu Pengawasan', targetStatus: 'Sakit', nilai: jumlah(daftar.filter(t => t.status === 'Sakit')), ikon: 'medication_liquid', latar: 'bg-tertiary-fixed/60 text-tertiary', kelas: 'text-tertiary' },
    { judul: 'Terjual', targetStatus: 'Terjual', nilai: jumlah(daftar.filter(t => t.status === 'Terjual')), ikon: 'sell', latar: 'bg-secondary-fixed/40 text-secondary', kelas: 'text-on-surface' },
  ]

  return (
    <Layout>
      <div className="space-y-6 sm:space-y-8">
        {/* Judul dan tombol tambah */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-body-sm text-body-sm text-on-surface-variant">
              <button
                type="button"
                onClick={() => pindah('/dashboard')}
                className="hover:text-primary transition-colors flex items-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">home</span>
                Ternak Saya
              </button>
              <span className="material-symbols-outlined text-[14px]">chevron_right</span>
              <span className="text-on-surface font-semibold">Semua Ternak</span>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="font-headline-lg-mobile text-headline-lg-mobile sm:font-headline-lg sm:text-headline-lg font-bold text-on-surface tracking-tight">
                Daftar Ternak
              </h1>
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-surface-container font-label-sm text-label-sm text-primary font-bold">
                Unit Berkah Jaya
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => pindah('/ternak/form')}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md shadow-md hover:shadow-lg transition-all active:scale-95 self-start md:self-auto cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">add_circle</span>
            Tambah Ternak Baru
          </button>
        </div>

        {/* Kartu ringkasan */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {kartu.map(k => {
            const aktif = status === k.targetStatus
            return (
              <button
                key={k.judul}
                type="button"
                onClick={() => ubah(setStatus)(k.targetStatus)}
                className={
                  'p-4 sm:p-5 rounded-2xl bg-surface-container-lowest shadow-sm flex items-center justify-between gap-3 text-left transition-all cursor-pointer hover:shadow-md ' +
                  (aktif ? 'ring-2 ring-primary' : '')
                }
              >
                <div className="space-y-1 min-w-0">
                  <p className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">{k.judul}</p>
                  <p className={'font-metric-val text-metric-val ' + k.kelas}>
                    {k.nilai} <span className="font-body-sm text-body-sm font-normal text-on-surface-variant">Ekor</span>
                  </p>
                </div>
                <div className={'w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ' + k.latar}>
                  <span className="material-symbols-outlined text-[28px]">{k.ikon}</span>
                </div>
              </button>
            )
          })}
        </div>

        {/* Tab komoditas, pencarian, dan filter */}
        <div className="bg-surface-container-lowest rounded-2xl shadow-sm p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => ubah(setKomoditas)('Semua')}
              className={
                'px-5 py-2.5 rounded-xl font-label-md text-label-md flex items-center gap-2 shrink-0 transition-colors cursor-pointer ' +
                (komoditas === 'Semua'
                  ? 'bg-primary-container text-on-primary-container shadow-sm'
                  : 'bg-surface-container-low hover:bg-surface-container text-on-surface-variant')
              }
            >
              <span>Semua Ternak</span>
              <span className={'px-2 py-0.5 rounded-full font-bold text-label-sm ' + (komoditas === 'Semua' ? 'bg-white/20' : 'bg-surface-container')}>
                {jumlah(daftar)}
              </span>
            </button>
            {daftarKomoditas.map(k => (
              <button
                key={k.nama}
                type="button"
                onClick={() => ubah(setKomoditas)(k.nama)}
                className={
                  'px-5 py-2.5 rounded-xl font-label-md text-label-md flex items-center gap-2 shrink-0 transition-colors cursor-pointer ' +
                  (komoditas === k.nama
                    ? 'bg-primary-container text-on-primary-container shadow-sm'
                    : 'bg-surface-container-low hover:bg-surface-container text-on-surface-variant')
                }
              >
                <span>{k.emoji}</span>
                <span>{k.nama}</span>
                <span className={'px-2 py-0.5 rounded-full font-semibold text-label-sm ' + (komoditas === k.nama ? 'bg-white/20' : 'bg-surface-container')}>
                  {jumlah(daftar.filter(t => t.komoditas === k.nama))}
                </span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
            <div className="lg:col-span-6 relative">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">search</span>
              <input
                type="text"
                value={cari}
                onChange={e => ubah(setCari)(e.target.value)}
                placeholder="Cari kode, ras, atau komoditas..."
                className="w-full h-12 pl-12 pr-4 rounded-xl bg-surface-container-low font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant outline-none focus:bg-surface transition-all"
              />
            </div>
            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="relative">
                <select value={komoditas} onChange={e => ubah(setKomoditas)(e.target.value)} className={kelasPilihan}>
                  <option value="Semua">Komoditas: Semua</option>
                  {daftarKomoditas.map(k => <option key={k.nama} value={k.nama}>{k.nama}</option>)}
                </select>
                <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px] pointer-events-none">unfold_more</span>
              </div>
              <div className="relative">
                <select value={status} onChange={e => ubah(setStatus)(e.target.value)} className={kelasPilihan}>
                  <option value="Semua">Status: Semua</option>
                  <option value="Sehat">Sehat</option>
                  <option value="Sakit">Sakit</option>
                  <option value="Terjual">Terjual</option>
                </select>
                <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px] pointer-events-none">unfold_more</span>
              </div>
            </div>
          </div>
        </div>

        {/* Tabel */}
        <div className="bg-surface-container-lowest rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider">
                  <th className="py-4 px-6">Kode Ternak</th>
                  <th className="py-4 px-4">Komoditas</th>
                  <th className="py-4 px-4">Ras</th>
                  <th className="py-4 px-4">Jumlah</th>
                  <th className="py-4 px-4">Status</th>
                  <th className="py-4 px-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="font-body-sm text-body-sm text-on-surface">
                {tampil.map((t, i) => {
                  const k = daftarKomoditas.find(x => x.nama === t.komoditas)
                  const s = kelasStatus[t.status]
                  return (
                    <tr key={t.id} className={'hover:bg-surface-container-low/70 transition-colors ' + (i % 2 === 1 ? 'bg-surface-container-low/20' : '')}>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3.5">
                          <div className={'w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0 shadow-sm ' + k.latar}>
                            {k.emoji}
                          </div>
                          <span className="font-title-lg text-title-lg font-bold text-on-surface leading-tight">{t.kode}</span>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span className="font-label-md text-label-md text-on-surface">{t.komoditas}</span>
                      </td>
                      <td className="py-4 px-4">{t.ras}</td>
                      <td className="py-4 px-4">
                        <span className="font-title-lg text-title-lg font-bold text-on-surface">{t.jumlah}</span>{' '}
                        <span className="text-on-surface-variant">ekor</span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={'inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label-sm text-label-sm font-bold ' + s.badge}>
                            <span className={'w-2 h-2 rounded-full ' + s.titik}></span>
                            {t.status}
                          </span>
                          {t.isPosted && t.status === 'Sehat' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary/15 text-primary font-label-sm text-label-sm font-semibold">
                              Diposting
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            title="Edit data"
                            onClick={() => pindah(`/ternak/form?mode=edit&id=${t.id}`)}
                            className="p-2 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[18px]">edit</span>
                          </button>
                          {adminAktif && (
                            <>
                              <button
                                type="button"
                                title="Hapus data"
                                onClick={() => setHapus(t)}
                                className="p-2 rounded-lg text-on-surface-variant hover:text-tertiary hover:bg-tertiary-fixed/60 transition-colors cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-[18px]">delete</span>
                              </button>
                              {t.status === 'Sakit' ? (
                                <button
                                  type="button"
                                  disabled
                                  title="Ternak sakit tidak dapat diposting"
                                  className="px-2.5 py-1.5 rounded-lg bg-surface-container text-on-surface-variant/50 font-label-sm text-label-sm cursor-not-allowed"
                                >
                                  Posting
                                </button>
                              ) : t.status === 'Terjual' ? null : t.isPosted ? (
                                <button
                                  type="button"
                                  onClick={() => batalPosting(t)}
                                  className="px-2.5 py-1.5 rounded-lg bg-tertiary-fixed/60 text-tertiary hover:brightness-95 font-label-sm text-label-sm font-semibold cursor-pointer"
                                >
                                  Batal Posting
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => bukaDialogPosting(t)}
                                  className="px-2.5 py-1.5 rounded-lg bg-primary text-on-primary hover:brightness-105 font-label-sm text-label-sm font-semibold cursor-pointer"
                                >
                                  Posting
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {hasil.length === 0 && (
              <div className="py-12 text-center text-on-surface-variant font-body-md text-body-md">
                <span className="material-symbols-outlined text-[40px] block mb-2">search_off</span>
                Data tidak ditemukan
              </div>
            )}
          </div>

          {/* Penomoran halaman */}
          <div className="px-6 py-4 bg-surface-container-low flex flex-col sm:flex-row items-center justify-between gap-4 font-body-sm text-body-sm text-on-surface-variant">
            <div>
              Menampilkan{' '}
              <span className="font-semibold text-on-surface">
                {hasil.length === 0 ? 0 : awal + 1} - {awal + tampil.length}
              </span>{' '}
              dari <span className="font-semibold text-on-surface">{hasil.length}</span> catatan data
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={halamanAktif === 1}
                onClick={() => setHalaman(halamanAktif - 1)}
                className="p-2 rounded-lg hover:bg-surface-container text-on-surface-variant disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[18px]">chevron_left</span>
              </button>
              {Array.from({ length: totalHalaman }, (_, i) => i + 1).map(n => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setHalaman(n)}
                  className={
                    'w-8 h-8 rounded-lg font-label-sm text-label-sm cursor-pointer ' +
                    (n === halamanAktif
                      ? 'bg-primary-container text-on-primary-container font-bold'
                      : 'hover:bg-surface-container text-on-surface')
                  }
                >
                  {n}
                </button>
              ))}
              <button
                type="button"
                disabled={halamanAktif === totalHalaman}
                onClick={() => setHalaman(halamanAktif + 1)}
                className="p-2 rounded-lg hover:bg-surface-container text-on-surface-variant disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[18px]">chevron_right</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Popup posting ke katalog pembeli */}
      {modalPosting && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setModalPosting(null)}
        >
          <div
            className="max-w-lg w-full bg-surface-container-lowest rounded-3xl shadow-2xl p-6 sm:p-7 text-left max-h-[90dvh] overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <h3 className="font-headline-md text-headline-md font-bold text-on-surface">Posting ke Katalog Pembeli</h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                  {modalPosting.kode} &bull; {modalPosting.komoditas} ({modalPosting.ras})
                </p>
              </div>
              <button type="button" onClick={() => setModalPosting(null)} className="p-2 rounded-xl hover:bg-surface-container cursor-pointer">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={simpanPosting} className="space-y-4">
              <label className="block space-y-1.5">
                <span className="font-label-sm text-label-sm text-on-surface">Harga Jual (Rp) {modalPosting.komoditas.includes('Ikan') ? 'per ekor' : ''} *</span>
                <input
                  type="number"
                  min="1"
                  required
                  value={hargaPost}
                  onChange={e => setHargaPost(e.target.value)}
                  placeholder="Contoh: 18500000"
                  className="h-12 w-full rounded-xl bg-surface-container-low px-3.5 font-body-md text-body-md outline-none focus:ring-2 focus:ring-primary/20"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="font-label-sm text-label-sm text-on-surface">Foto Ternak (bisa pilih lebih dari satu)</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={pilihFotoPosting}
                  className="w-full rounded-xl bg-surface-container-low p-2.5 font-body-sm text-body-sm file:mr-3 file:rounded-lg file:border-0 file:bg-primary/10 file:px-3 file:py-1.5 file:font-label-sm file:text-primary"
                />
              </label>
              {fotoPost.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {fotoPost.map((src, idx) => (
                    <div key={idx} className="relative w-16 h-16 rounded-xl overflow-hidden border border-surface-container">
                      <img src={src} alt={`Foto ${idx + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setFotoPost(fotoPost.filter((_, i) => i !== idx))}
                        className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/60 text-white text-xs flex items-center justify-center cursor-pointer"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <label className="block space-y-1.5">
                <span className="font-label-sm text-label-sm text-on-surface">Catatan / Deskripsi Singkat</span>
                <textarea
                  rows="3"
                  value={deskripsiPost}
                  onChange={e => setDeskripsiPost(e.target.value)}
                  placeholder="Contoh: Sapi sehat, nafsu makan baik, siap kirim."
                  className="w-full rounded-xl bg-surface-container-low p-3 font-body-md text-body-md outline-none focus:ring-2 focus:ring-primary/20"
                />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalPosting(null)} className="px-4 py-2.5 rounded-xl font-label-md text-label-md text-on-surface-variant hover:bg-surface-container cursor-pointer">
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={memuatPost}
                  className="px-5 py-2.5 rounded-xl bg-primary text-on-primary font-label-md text-label-md hover:brightness-105 cursor-pointer disabled:opacity-60"
                >
                  {memuatPost ? 'Memposting...' : 'Posting ke Katalog'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Popup hapus */}
      {hapus && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setHapus(null)}
        >
          <div
            className="max-w-md w-full bg-surface-container-lowest rounded-2xl shadow-2xl p-6 sm:p-7 border border-slate-100/80 text-left"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start gap-4 mb-4">
              <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center shrink-0 ring-8 ring-red-50/50 text-red-600">
                <span className="material-symbols-outlined text-[26px]">warning</span>
              </div>
              <div className="flex-1">
                <h3 className="font-title-lg text-title-lg font-bold text-on-surface tracking-tight leading-snug">Hapus Data Ternak?</h3>
                <p className="font-body-sm text-body-sm text-slate-500 mt-0.5">Konfirmasi penghapusan data ternak.</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-surface-container-low border border-slate-100 mb-5 flex items-center gap-3">
              <span className="material-symbols-outlined text-slate-500 text-[20px]">info</span>
              <p className="font-body-sm text-body-sm text-slate-600">
                Data ternak{' '}
                <span className="font-semibold text-on-surface">{hapus.kode} ({hapus.komoditas} {hapus.ras})</span>{' '}
                yang dihapus tidak dapat dikembalikan dari sistem.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setHapus(null)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 font-label-md text-label-md text-slate-700 font-semibold transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={konfirmasiHapus}
                className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-label-md text-label-md font-semibold shadow-md shadow-red-200 transition-all flex items-center gap-2 active:scale-95 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">delete</span>
                <span>Hapus</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}