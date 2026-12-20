import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Layout from '../components/Layout'
import { apiRequest, getToken, isAdmin } from '../api'

const formatRupiah = n => 'Rp ' + Number(n || 0).toLocaleString('id-ID')
const formatTanggal = t => t ? new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'

const kategoriDefault = ['Telur Ayam', 'Telur Bebek', 'Susu Sapi', 'Lainnya (Kustom)']
const satuanDefault = ['butir', 'tray', 'liter', 'kg', 'botol', 'karung']

export default function HasilTernak() {
  const pindah = useNavigate()
  const adminAktif = isAdmin()
  const [items, setItems] = useState([])
  const [modal, setModal] = useState(null) // null | { mode: 'tambah' | 'edit' | 'stok', item }
  const [kategori, setKategori] = useState('Telur Ayam')
  const [kategoriKustom, setKategoriKustom] = useState('')
  const [foto, setFoto] = useState([])
  const [error, setError] = useState('')

  function muatData() {
    apiRequest('/hasil-ternak')
      .then(res => setItems(Array.isArray(res.data) ? res.data : []))
      .catch(() => setItems([]))
  }

  useEffect(() => {
    if (!getToken()) {
      pindah('/login')
      return
    }
    muatData()
  }, [pindah])

  function bukaTambah() {
    setError('')
    setKategori('Telur Ayam')
    setKategoriKustom('')
    setFoto([])
    setModal({ mode: 'tambah', item: null })
  }

  function bukaEdit(item) {
    setError('')
    const isPreset = kategoriDefault.includes(item.kategori)
    setKategori(isPreset ? item.kategori : 'Lainnya (Kustom)')
    setKategoriKustom(isPreset ? '' : item.kategori)
    setFoto(item.foto || [])
    setModal({ mode: 'edit', item })
  }

  function pilihFoto(e) {
    const files = Array.from(e.target.files || [])
    files.forEach(file => {
      const reader = new FileReader()
      reader.onload = () => setFoto(prev => [...prev, String(reader.result || '')])
      reader.readAsDataURL(file)
    })
  }

  async function simpanProduk(e) {
    e.preventDefault()
    setError('')
    const form = new FormData(e.currentTarget)
    const katFinal = kategori === 'Lainnya (Kustom)' ? (kategoriKustom.trim() || 'Lainnya') : kategori
    const payload = {
      nama: String(form.get('nama') || '').trim(),
      kategori: katFinal,
      stok: Number(form.get('stok') || 0),
      satuan: String(form.get('satuan') || 'butir'),
      harga: adminAktif ? Number(form.get('harga') || 0) : (modal.item?.harga || 0),
      deskripsi: String(form.get('deskripsi') || '').trim(),
      tanggalPanen: String(form.get('tanggalPanen') || new Date().toISOString().slice(0, 10)),
      foto,
    }
    try {
      if (modal.mode === 'edit' && modal.item) {
        await apiRequest(`/hasil-ternak/${modal.item._id}`, { method: 'PUT', body: JSON.stringify(payload) })
      } else {
        await apiRequest('/hasil-ternak', { method: 'POST', body: JSON.stringify(payload) })
      }
      setModal(null)
      muatData()
    } catch (err) {
      setError(err.message || 'Gagal menyimpan produk')
    }
  }

  async function simpanStok(e) {
    e.preventDefault()
    setError('')
    const form = new FormData(e.currentTarget)
    try {
      await apiRequest(`/hasil-ternak/${modal.item._id}/stok`, {
        method: 'POST',
        body: JSON.stringify({
          tipe: String(form.get('tipe')),
          jumlah: Number(form.get('jumlah')),
          keterangan: String(form.get('keterangan') || '').trim(),
        }),
      })
      setModal(null)
      muatData()
    } catch (err) {
      setError(err.message || 'Gagal memperbarui stok')
    }
  }

  async function togglePosting(item) {
    try {
      await apiRequest(`/hasil-ternak/${item._id}`, {
        method: 'PUT',
        body: JSON.stringify({ isPosted: !item.isPosted }),
      })
      muatData()
    } catch (err) {
      alert(err.message || 'Gagal mengubah status posting')
    }
  }

  async function hapusProduk(id) {
    if (!window.confirm('Hapus produk hasil ternak ini?')) return
    try {
      await apiRequest(`/hasil-ternak/${id}`, { method: 'DELETE' })
      muatData()
    } catch (err) {
      alert(err.message || 'Gagal menghapus produk')
    }
  }

  const totalStok = items.reduce((a, b) => a + Number(b.stok || 0), 0)
  const totalDiposting = items.filter(i => i.isPosted).length

  return (
    <Layout>
      <div className="space-y-6">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-headline-lg text-headline-lg text-on-surface">Hasil Ternak</h1>
            <p className="font-body-md text-body-md text-on-surface-variant mt-1">
              Kelola produksi telur, susu, dan produk peternakan lainnya.
            </p>
          </div>
          <button
            type="button"
            onClick={bukaTambah}
            className="inline-flex items-center gap-2 rounded-2xl bg-primary px-5 py-3 font-label-md text-label-md text-on-primary shadow-sm hover:brightness-105 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">add_circle</span>
            <span>Tambah Hasil Ternak</span>
          </button>
        </header>

        {/* Kartu ringkasan */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-3xl bg-surface-container-lowest p-5 shadow-sm">
            <p className="font-label-sm text-label-sm text-on-surface-variant">Total Jenis Produk</p>
            <p className="mt-2 font-headline-md text-headline-md font-bold text-on-surface">{items.length}</p>
          </div>
          <div className="rounded-3xl bg-surface-container-lowest p-5 shadow-sm">
            <p className="font-label-sm text-label-sm text-on-surface-variant">Total Stok Tersedia</p>
            <p className="mt-2 font-headline-md text-headline-md font-bold text-primary">{totalStok.toLocaleString('id-ID')}</p>
          </div>
          <div className="rounded-3xl bg-surface-container-lowest p-5 shadow-sm">
            <p className="font-label-sm text-label-sm text-on-surface-variant">Jumlah Diposting</p>
            <p className="mt-2 font-headline-md text-headline-md font-bold text-on-surface">{totalDiposting}</p>
          </div>
        </section>

        {/* Tabel */}
        <section className="overflow-hidden rounded-3xl bg-surface-container-lowest shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead className="bg-surface-container-low font-label-sm text-label-sm text-on-surface-variant">
                <tr>
                  <th className="px-5 py-3">Nama Produk</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3">Stok Tersedia</th>
                  <th className="px-4 py-3">Satuan</th>
                  {adminAktif && <th className="px-4 py-3">Harga</th>}
                  <th className="px-4 py-3">Status Posting</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container">
                {items.map(item => (
                  <tr key={item._id} className="font-body-sm text-body-sm text-on-surface">
                    <td className="px-5 py-4 font-label-md text-label-md font-semibold">{item.nama}</td>
                    <td className="px-4 py-4 text-on-surface-variant">{item.kategori}</td>
                    <td className="px-4 py-4 font-bold">{Number(item.stok).toLocaleString('id-ID')}</td>
                    <td className="px-4 py-4 text-on-surface-variant">{item.satuan}</td>
                    {adminAktif && <td className="px-4 py-4 font-medium">{formatRupiah(item.harga)}</td>}
                    <td className="px-4 py-4">
                      <span className={`rounded-full px-3 py-1 font-label-sm text-label-sm font-semibold ${item.isPosted ? 'bg-primary-fixed/50 text-primary' : 'bg-surface-container text-on-surface-variant'}`}>
                        {item.isPosted ? 'Diposting' : 'Draft'}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => { setError(''); setModal({ mode: 'stok', item }) }}
                          className="px-2.5 py-1.5 rounded-lg bg-primary/10 text-primary font-label-sm text-label-sm hover:bg-primary/20 cursor-pointer"
                        >
                          +/- Stok
                        </button>
                        <button
                          type="button"
                          title="Edit"
                          onClick={() => bukaEdit(item)}
                          className="p-1.5 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[18px]">edit</span>
                        </button>
                        {adminAktif && (
                          <>
                            <button
                              type="button"
                              onClick={() => togglePosting(item)}
                              className={`px-2.5 py-1.5 rounded-lg font-label-sm text-label-sm font-semibold cursor-pointer ${
                                item.isPosted ? 'bg-tertiary-fixed/60 text-tertiary' : 'bg-primary text-on-primary'
                              }`}
                            >
                              {item.isPosted ? 'Batal Posting' : 'Posting'}
                            </button>
                            <button
                              type="button"
                              title="Hapus"
                              onClick={() => hapusProduk(item._id)}
                              className="p-1.5 rounded-lg text-on-surface-variant hover:text-tertiary hover:bg-tertiary-fixed/60 cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-[18px]">delete</span>
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {items.length === 0 && (
              <div className="p-10 text-center text-on-surface-variant">
                Belum ada data hasil ternak. Klik "Tambah Hasil Ternak" untuk memulai.
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Modal Tambah / Edit */}
      {modal && (modal.mode === 'tambah' || modal.mode === 'edit') && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/40 p-4" onMouseDown={e => { if (e.target === e.currentTarget) setModal(null) }}>
          <section className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl bg-surface-container-lowest p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-headline-md text-headline-md text-on-surface">{modal.mode === 'edit' ? 'Edit Hasil Ternak' : 'Tambah Hasil Ternak'}</h2>
              <button type="button" onClick={() => setModal(null)} className="p-2 rounded-xl hover:bg-surface-container cursor-pointer">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={simpanProduk} className="space-y-4">
              {error && <div className="p-3 rounded-xl bg-error-container text-on-error-container text-sm">{error}</div>}
              <label className="block space-y-1">
                <span className="font-label-sm text-label-sm">Nama Produk *</span>
                <input name="nama" required defaultValue={modal.item?.nama || ''} placeholder="Contoh: Telur Ayam Kampung Segar" className="h-11 w-full rounded-xl bg-surface-container-low px-3 outline-none" />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-label-sm text-label-sm">Kategori</span>
                  <select value={kategori} onChange={e => setKategori(e.target.value)} className="h-11 w-full rounded-xl bg-surface-container-low px-3 outline-none">
                    {kategoriDefault.map(k => <option key={k} value={k}>{k}</option>)}
                  </select>
                </label>
                {kategori === 'Lainnya (Kustom)' && (
                  <label className="block space-y-1">
                    <span className="font-label-sm text-label-sm">Kategori Kustom</span>
                    <input value={kategoriKustom} onChange={e => setKategoriKustom(e.target.value)} placeholder="Contoh: Susu Kambing" className="h-11 w-full rounded-xl bg-surface-container-low px-3 outline-none" />
                  </label>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-label-sm text-label-sm">Stok Awal</span>
                  <input name="stok" type="number" min="0" required defaultValue={modal.item?.stok ?? 0} className="h-11 w-full rounded-xl bg-surface-container-low px-3 outline-none" />
                </label>
                <label className="block space-y-1">
                  <span className="font-label-sm text-label-sm">Satuan</span>
                  <select name="satuan" defaultValue={modal.item?.satuan || 'butir'} className="h-11 w-full rounded-xl bg-surface-container-low px-3 outline-none">
                    {satuanDefault.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </label>
              </div>
              {adminAktif && (
                <label className="block space-y-1">
                  <span className="font-label-sm text-label-sm">Harga per Satuan (Rp)</span>
                  <input name="harga" type="number" min="0" defaultValue={modal.item?.harga ?? 0} className="h-11 w-full rounded-xl bg-surface-container-low px-3 outline-none" />
                </label>
              )}
              <label className="block space-y-1">
                <span className="font-label-sm text-label-sm">Tanggal Produksi / Panen</span>
                <input name="tanggalPanen" type="date" defaultValue={modal.item?.tanggalPanen ? String(modal.item.tanggalPanen).slice(0, 10) : new Date().toISOString().slice(0, 10)} className="h-11 w-full rounded-xl bg-surface-container-low px-3 outline-none" />
              </label>
              <label className="block space-y-1">
                <span className="font-label-sm text-label-sm">Foto Produk</span>
                <input type="file" accept="image/*" multiple onChange={pilihFoto} className="w-full rounded-xl bg-surface-container-low p-2 text-sm" />
              </label>
              <label className="block space-y-1">
                <span className="font-label-sm text-label-sm">Deskripsi</span>
                <textarea name="deskripsi" rows="2" defaultValue={modal.item?.deskripsi || ''} className="w-full rounded-xl bg-surface-container-low p-3 outline-none" />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModal(null)} className="px-4 py-2 rounded-xl text-on-surface-variant hover:bg-surface-container cursor-pointer">Batal</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-primary text-on-primary font-semibold cursor-pointer">Simpan</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* Modal Tambah / Kurangi Stok */}
      {modal && modal.mode === 'stok' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/40 p-4" onMouseDown={e => { if (e.target === e.currentTarget) setModal(null) }}>
          <section className="w-full max-w-md rounded-3xl bg-surface-container-lowest p-6 shadow-xl">
            <h2 className="font-headline-md text-headline-md text-on-surface mb-1">Ubah Stok: {modal.item.nama}</h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">Stok saat ini: {modal.item.stok} {modal.item.satuan}</p>
            <form onSubmit={simpanStok} className="space-y-4">
              {error && <div className="p-3 rounded-xl bg-error-container text-on-error-container text-sm">{error}</div>}
              <label className="block space-y-1">
                <span className="font-label-sm text-label-sm">Jenis Perubahan</span>
                <select name="tipe" className="h-11 w-full rounded-xl bg-surface-container-low px-3 outline-none">
                  <option value="tambah">Tambah Stok (Hasil Produksi)</option>
                  <option value="kurangi">Kurangi Stok (Terjual / Rusak)</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="font-label-sm text-label-sm">Jumlah ({modal.item.satuan})</span>
                <input name="jumlah" type="number" min="1" required className="h-11 w-full rounded-xl bg-surface-container-low px-3 outline-none" />
              </label>
              <label className="block space-y-1">
                <span className="font-label-sm text-label-sm">Keterangan</span>
                <input name="keterangan" placeholder="Contoh: Panen pagi" className="h-11 w-full rounded-xl bg-surface-container-low px-3 outline-none" />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModal(null)} className="px-4 py-2 rounded-xl text-on-surface-variant hover:bg-surface-container cursor-pointer">Batal</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-primary text-on-primary font-semibold cursor-pointer">Simpan Stok</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </Layout>
  )
}
