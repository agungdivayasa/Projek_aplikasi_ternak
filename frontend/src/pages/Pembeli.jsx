import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { apiRequest } from '../api'

const formatRupiah = n => 'Rp ' + Number(n || 0).toLocaleString('id-ID')
const formatTanggal = t => t ? new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '-'

function hitungUmur(birthDate) {
  if (!birthDate) return '-'
  const lahir = new Date(birthDate)
  const now = new Date()
  const bulan = (now.getFullYear() - lahir.getFullYear()) * 12 + (now.getMonth() - lahir.getMonth())
  if (bulan < 1) return '< 1 bulan'
  if (bulan < 12) return `${bulan} bulan`
  const tahun = Math.floor(bulan / 12)
  const sisa = bulan % 12
  return sisa > 0 ? `${tahun} thn ${sisa} bln` : `${tahun} tahun`
}

const KOMODITAS_LIST = ['Semua', 'Sapi', 'Kambing', 'Babi', 'Domba', 'Ayam', 'Bebek', 'Ikan', 'Bibit Ikan']
const FALLBACK_IMG = 'https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=800&q=80'

export default function Pembeli() {
  const [tab, setTab] = useState('ternak') // 'ternak' | 'hasil'
  const [ternak, setTernak] = useState([])
  const [hasil, setHasil] = useState([])
  const [loading, setLoading] = useState(true)
  const [cari, setCari] = useState('')
  const [komoditas, setKomoditas] = useState('Semua')
  const [urut, setUrut] = useState('terbaru')
  const [favorit, setFavorit] = useState(() => {
    try { return JSON.parse(localStorage.getItem('ternakku.favorit') || '[]') } catch { return [] }
  })
  const [hanyaFavorit, setHanyaFavorit] = useState(false)
  const [detail, setDetail] = useState(null) // { tipe: 'ternak' | 'hasil', item }
  const [pesanModal, setPesanModal] = useState(null)
  const [jumlahPesan, setJumlahPesan] = useState(1)
  const [namaPembeli, setNamaPembeli] = useState('')
  const [waPembeli, setWaPembeli] = useState('')
  const [catatanPesan, setCatatanPesan] = useState('')
  const [suksesPesan, setSuksesPesan] = useState('')

  useEffect(() => {
    setLoading(true)
    Promise.all([
      apiRequest('/public/livestock').catch(() => ({ data: [] })),
      apiRequest('/public/hasil-ternak').catch(() => ({ data: [] })),
    ]).then(([resT, resH]) => {
      setTernak(Array.isArray(resT.data) ? resT.data : [])
      setHasil(Array.isArray(resH.data) ? resH.data : [])
    }).finally(() => setLoading(false))
  }, [])

  function toggleFavorit(id) {
    const baru = favorit.includes(id) ? favorit.filter(x => x !== id) : [...favorit, id]
    setFavorit(baru)
    localStorage.setItem('ternakku.favorit', JSON.stringify(baru))
  }

  const ternakTampil = useMemo(() => {
    let list = ternak.filter(t => {
      const sp = (t.species || '').toLowerCase()
      const cocokKom = komoditas === 'Semua' || sp === komoditas.toLowerCase()
      const cocokFav = !hanyaFavorit || favorit.includes(t._id)
      const q = cari.trim().toLowerCase()
      const cocokCari = !q || `${t.code || ''} ${t.name || ''} ${t.breed || ''} ${t.species || ''}`.toLowerCase().includes(q)
      return cocokKom && cocokFav && cocokCari
    })
    if (urut === 'termurah') list = [...list].sort((a, b) => (a.sellingPrice || 0) - (b.sellingPrice || 0))
    if (urut === 'termahal') list = [...list].sort((a, b) => (b.sellingPrice || 0) - (a.sellingPrice || 0))
    if (urut === 'terberat') list = [...list].sort((a, b) => (b.currentWeightKg || 0) - (a.currentWeightKg || 0))
    return list
  }, [ternak, komoditas, hanyaFavorit, favorit, cari, urut])

  const hasilTampil = useMemo(() => {
    return hasil.filter(h => {
      const cocokFav = !hanyaFavorit || favorit.includes(h._id)
      const q = cari.trim().toLowerCase()
      const cocokCari = !q || `${h.nama || ''} ${h.kategori || ''}`.toLowerCase().includes(q)
      return cocokFav && cocokCari
    })
  }, [hasil, hanyaFavorit, favorit, cari])

  async function kirimPesanan(e) {
    e.preventDefault()
    if (!pesanModal) return
    try {
      await apiRequest('/public/orders', {
        method: 'POST',
        body: JSON.stringify({
          itemType: pesanModal.tipe,
          itemId: pesanModal.item._id,
          quantity: Number(jumlahPesan) || 1,
          buyerName: namaPembeli.trim(),
          buyerWhatsapp: waPembeli.trim(),
          notes: catatanPesan.trim(),
        }),
      })
      const namaItem = pesanModal.tipe === 'ternak'
        ? `${pesanModal.item.code || ''} ${pesanModal.item.name || pesanModal.item.breed}`
        : pesanModal.item.nama
      const harga = pesanModal.tipe === 'ternak' ? (pesanModal.item.sellingPrice || 0) : (pesanModal.item.harga || 0)
      const teksWa = encodeURIComponent(
        `Halo TernakKu, saya ${namaPembeli.trim()} ingin memesan:\n- Produk: ${namaItem}\n- Jumlah: ${jumlahPesan}\n- Total: ${formatRupiah(harga * jumlahPesan)}\n- Catatan: ${catatanPesan || '-'}`
      )
      setSuksesPesan('Pesanan berhasil dikirim! Membuka WhatsApp penjual...')
      setPesanModal(null)
      window.open(`https://wa.me/6281234567890?text=${teksWa}`, '_blank')
    } catch (err) {
      alert(err.message || 'Gagal mengirim pesanan')
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F8F4] text-[#1F2A1F] font-sans antialiased">
      {/* Navbar Atas */}
      <header className="sticky top-0 z-40 bg-[#0F3B1E] text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-3">
          <Link to="/pembeli" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-full bg-[#4A7C2F] flex items-center justify-center">
              <span className="material-symbols-outlined text-white text-[20px]">agriculture</span>
            </div>
            <div>
              <span className="block font-bold text-base sm:text-lg leading-none">TernakKu</span>
              <span className="block text-[10px] tracking-widest uppercase text-[#8BC53F]">Katalog Pembeli</span>
            </div>
          </Link>

          <div className="flex-1 max-w-xl">
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7568] text-[20px]">search</span>
              <input
                type="text"
                value={cari}
                onChange={e => setCari(e.target.value)}
                placeholder="Cari kode ternak (SPI-001), jenis, atau hasil ternak..."
                className="w-full h-10 sm:h-11 pl-10 pr-4 rounded-full bg-white text-[#1F2A1F] text-sm placeholder:text-[#6B7568] outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setHanyaFavorit(!hanyaFavorit)}
              className={`px-3 py-2 rounded-full text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                hanyaFavorit ? 'bg-[#8BC53F] text-[#0F3B1E]' : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">favorite</span>
              <span className="hidden sm:inline">Favorit ({favorit.length})</span>
            </button>
            <a
              href="https://wa.me/6281234567890"
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-2 rounded-full bg-[#4A7C2F] hover:bg-[#3d6826] text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]">chat</span>
              <span className="hidden md:inline">Hubungi Penjual</span>
            </a>
          </div>
        </div>
      </header>

      {/* Hero Pilihan Utama */}
      <section className="bg-gradient-to-r from-[#0F3B1E] to-[#1A4D2E] text-white py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl sm:text-4xl font-bold">
            Ternak Sehat. <span className="text-[#8BC53F]">Kualitas Terjamin.</span>
          </h1>
          <p className="text-white/80 text-sm sm:text-base mt-1.5 max-w-2xl">
            Pilih ternak hidup atau hasil ternak segar langsung dari peternakan kami.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
            <button
              type="button"
              onClick={() => setTab('ternak')}
              className={`p-5 rounded-2xl text-left flex items-center justify-between transition-all cursor-pointer border-2 ${
                tab === 'ternak' ? 'bg-white text-[#1F2A1F] border-[#8BC53F] shadow-lg' : 'bg-white/10 text-white border-white/15 hover:bg-white/15'
              }`}
            >
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#4A7C2F] bg-[#8BC53F]/20 px-2.5 py-0.5 rounded-full">
                  {ternak.length} Tersedia
                </span>
                <h2 className="text-xl font-bold mt-2">Beli Ternak</h2>
                <p className={`text-sm mt-0.5 ${tab === 'ternak' ? 'text-[#6B7568]' : 'text-white/75'}`}>
                  Sapi, Kambing, Domba, Ayam, Bebek, Ikan &amp; Bibit Ikan
                </p>
              </div>
              <span className="material-symbols-outlined text-[36px] text-[#4A7C2F]">pets</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('hasil')}
              className={`p-5 rounded-2xl text-left flex items-center justify-between transition-all cursor-pointer border-2 ${
                tab === 'hasil' ? 'bg-white text-[#1F2A1F] border-[#8BC53F] shadow-lg' : 'bg-white/10 text-white border-white/15 hover:bg-white/15'
              }`}
            >
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#4A7C2F] bg-[#8BC53F]/20 px-2.5 py-0.5 rounded-full">
                  {hasil.length} Produk Ready
                </span>
                <h2 className="text-xl font-bold mt-2">Beli Hasil Ternak</h2>
                <p className={`text-sm mt-0.5 ${tab === 'hasil' ? 'text-[#6B7568]' : 'text-white/75'}`}>
                  Telur Ayam, Telur Bebek, Susu Sapi &amp; Produk Segar
                </p>
              </div>
              <span className="material-symbols-outlined text-[36px] text-[#4A7C2F]">egg</span>
            </button>
          </div>
        </div>
      </section>

      {suksesPesan && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
          <div className="p-4 rounded-2xl bg-[#dcfce7] text-[#166534] font-medium flex items-center justify-between">
            <span>{suksesPesan}</span>
            <button type="button" onClick={() => setSuksesPesan('')} className="font-bold cursor-pointer">×</button>
          </div>
        </div>
      )}

      {/* Filter & Masonry Grid */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {tab === 'ternak' && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {KOMODITAS_LIST.map(k => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKomoditas(k)}
                  className={`px-4 py-2 rounded-full text-sm font-semibold shrink-0 transition-colors cursor-pointer ${
                    komoditas === k ? 'bg-[#4A7C2F] text-white' : 'bg-white text-[#1F2A1F] border border-[#E6E9E1] hover:border-[#4A7C2F]'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
            <select
              value={urut}
              onChange={e => setUrut(e.target.value)}
              className="h-10 px-3.5 rounded-full bg-white border border-[#E6E9E1] text-sm outline-none cursor-pointer"
            >
              <option value="terbaru">Urutkan: Terbaru</option>
              <option value="termurah">Harga: Termurah</option>
              <option value="termahal">Harga: Termahal</option>
              <option value="terberat">Bobot: Terberat</option>
            </select>
          </div>
        )}

        {loading ? (
          <div className="py-16 text-center text-[#6B7568]">Memuat katalog dari database...</div>
        ) : tab === 'ternak' ? (
          ternakTampil.length === 0 ? (
            <div className="py-16 text-center bg-white rounded-2xl border border-[#E6E9E1]">
              <p className="font-semibold text-lg">Belum ada ternak yang tersedia pada kategori ini</p>
              <p className="text-sm text-[#6B7568] mt-1">Penjual belum memposting ternak atau stok sedang kosong.</p>
            </div>
          ) : (
            <div className="columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4">
              {ternakTampil.map(t => (
                <article
                  key={t._id}
                  onClick={() => setDetail({ tipe: 'ternak', item: t })}
                  className="break-inside-avoid bg-white rounded-2xl border border-[#E6E9E1] shadow-[0_4px_16px_rgba(0,0,0,0.06)] overflow-hidden hover:-translate-y-1 transition-all cursor-pointer group"
                >
                  <div className="relative overflow-hidden">
                    <img
                      src={t.photos?.[0] || FALLBACK_IMG}
                      alt={`${t.species} ${t.breed || ''}`}
                      loading="lazy"
                      className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    {t.code && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#0F3B1E]/90 text-white text-xs font-bold">
                        {t.code}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={e => { e.stopPropagation(); toggleFavorit(t._id) }}
                      className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center shadow-sm cursor-pointer"
                    >
                      <span className={`material-symbols-outlined text-[18px] ${favorit.includes(t._id) ? 'text-red-500' : 'text-[#6B7568]'}`}>
                        favorite
                      </span>
                    </button>
                  </div>
                  <div className="p-4 space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#4A7C2F]">{t.species}</p>
                    <h3 className="font-bold text-base text-[#1F2A1F] leading-snug">{t.breed || t.name}</h3>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#6B7568]">
                      <span>Umur: {hitungUmur(t.birthDate)}</span>
                      {t.currentWeightKg ? <span>Berat: {t.currentWeightKg} kg</span> : null}
                      {(t.species === 'ikan' || t.species === 'bibit ikan') && <span>Stok: {t.quantity} ekor</span>}
                    </div>
                    <p className="text-base font-bold text-[#0F3B1E] pt-1">
                      {t.sellingPrice ? formatRupiah(t.sellingPrice) : 'Hubungi Penjual'}
                      {(t.species === 'ikan' || t.species === 'bibit ikan') && t.sellingPrice ? ' / ekor' : ''}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )
        ) : hasilTampil.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-2xl border border-[#E6E9E1]">
            <p className="font-semibold text-lg">Belum ada hasil ternak yang diposting</p>
          </div>
        ) : (
          <div className="columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4">
            {hasilTampil.map(h => (
              <article
                key={h._id}
                onClick={() => setDetail({ tipe: 'hasil', item: h })}
                className="break-inside-avoid bg-white rounded-2xl border border-[#E6E9E1] shadow-[0_4px_16px_rgba(0,0,0,0.06)] overflow-hidden hover:-translate-y-1 transition-all cursor-pointer group"
              >
                <div className="relative overflow-hidden">
                  <img
                    src={h.foto?.[0] || FALLBACK_IMG}
                    alt={h.nama}
                    loading="lazy"
                    className="w-full h-44 object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#4A7C2F] text-white text-xs font-bold">
                    Ready {h.stok} {h.satuan}
                  </span>
                </div>
                <div className="p-4 space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#4A7C2F]">{h.kategori}</p>
                  <h3 className="font-bold text-base text-[#1F2A1F]">{h.nama}</h3>
                  <p className="text-base font-bold text-[#0F3B1E] pt-1">
                    {formatRupiah(h.harga)} / {h.satuan}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      {/* Modal Detail */}
      {detail && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setDetail(null)}>
          <div className="max-w-2xl w-full bg-white rounded-3xl overflow-hidden shadow-2xl max-h-[90dvh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="relative h-64 bg-[#F7F8F4]">
              <img
                src={(detail.tipe === 'ternak' ? detail.item.photos?.[0] : detail.item.foto?.[0]) || FALLBACK_IMG}
                alt="Detail produk"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/90 flex items-center justify-center shadow cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-6 space-y-4">
              {detail.tipe === 'ternak' ? (
                <>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="px-3 py-1 rounded-full bg-[#4A7C2F]/10 text-[#4A7C2F] text-xs font-bold uppercase">
                        {detail.item.code || detail.item.species}
                      </span>
                      <h2 className="text-2xl font-bold mt-2">{detail.item.breed || detail.item.name}</h2>
                    </div>
                    <p className="text-xl font-bold text-[#0F3B1E]">{formatRupiah(detail.item.sellingPrice)}</p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-[#F7F8F4] p-4 rounded-2xl text-sm">
                    <div><span className="block text-xs text-[#6B7568]">Komoditas</span><strong>{detail.item.species}</strong></div>
                    <div><span className="block text-xs text-[#6B7568]">Umur</span><strong>{hitungUmur(detail.item.birthDate)}</strong></div>
                    <div><span className="block text-xs text-[#6B7568]">Berat Terakhir</span><strong>{detail.item.currentWeightKg ? `${detail.item.currentWeightKg} kg` : '-'}</strong></div>
                    <div><span className="block text-xs text-[#6B7568]">Tanggal Lahir</span><strong>{formatTanggal(detail.item.birthDate)}</strong></div>
                    <div><span className="block text-xs text-[#6B7568]">Vaksin Terakhir</span><strong>{formatTanggal(detail.item.vaccineDate)}</strong></div>
                    <div><span className="block text-xs text-[#6B7568]">Stok Tersedia</span><strong>{detail.item.quantity} ekor</strong></div>
                  </div>
                  {detail.item.postDescription && <p className="text-sm text-[#6B7568]">{detail.item.postDescription}</p>}
                </>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="px-3 py-1 rounded-full bg-[#4A7C2F]/10 text-[#4A7C2F] text-xs font-bold">{detail.item.kategori}</span>
                      <h2 className="text-2xl font-bold mt-2">{detail.item.nama}</h2>
                    </div>
                    <p className="text-xl font-bold text-[#0F3B1E]">{formatRupiah(detail.item.harga)} / {detail.item.satuan}</p>
                  </div>
                  <p className="text-sm text-[#6B7568]">Stok tersedia: <strong>{detail.item.stok} {detail.item.satuan}</strong> &bull; Panen: {formatTanggal(detail.item.tanggalPanen)}</p>
                  {detail.item.deskripsi && <p className="text-sm text-[#6B7568]">{detail.item.deskripsi}</p>}
                </>
              )}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setJumlahPesan(1)
                    setPesanModal(detail)
                    setDetail(null)
                  }}
                  className="flex-1 py-3 rounded-full bg-[#4A7C2F] hover:bg-[#3d6826] text-white font-semibold cursor-pointer"
                >
                  {detail.tipe === 'ternak' ? 'Pesan Ternak Ini' : 'Pesan Sekarang'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Form Pemesanan */}
      {pesanModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setPesanModal(null)}>
          <div className="max-w-md w-full bg-white rounded-3xl p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-xl font-bold mb-1">Form Pemesanan</h3>
            <p className="text-sm text-[#6B7568] mb-4">
              {pesanModal.tipe === 'ternak' ? (pesanModal.item.breed || pesanModal.item.name) : pesanModal.item.nama}
            </p>
            <form onSubmit={kirimPesanan} className="space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold">Nama Lengkap *</span>
                <input required value={namaPembeli} onChange={e => setNamaPembeli(e.target.value)} placeholder="Contoh: Budi" className="w-full h-11 px-3 rounded-xl bg-[#F7F8F4] border border-[#E6E9E1] outline-none" />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold">Email *</span>
                <input type="email" required value={waPembeli} onChange={e => setWaPembeli(e.target.value)} placeholder="nama@email.com" className="w-full h-11 px-3 rounded-xl bg-[#F7F8F4] border border-[#E6E9E1] outline-none" />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold">Jumlah</span>
                <input
                  type="number"
                  min="1"
                  max={pesanModal.tipe === 'ternak' ? pesanModal.item.quantity : pesanModal.item.stok}
                  value={jumlahPesan}
                  onChange={e => setJumlahPesan(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-[#F7F8F4] border border-[#E6E9E1] outline-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold">Catatan (opsional)</span>
                <textarea rows="2" value={catatanPesan} onChange={e => setCatatanPesan(e.target.value)} className="w-full p-3 rounded-xl bg-[#F7F8F4] border border-[#E6E9E1] outline-none" />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setPesanModal(null)} className="px-4 py-2 rounded-full text-sm text-[#6B7568] cursor-pointer">Batal</button>
                <button type="submit" className="px-5 py-2 rounded-full bg-[#4A7C2F] text-white text-sm font-semibold cursor-pointer">Kirim &amp; Buka WhatsApp</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
