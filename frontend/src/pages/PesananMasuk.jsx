import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Layout from '../components/Layout'
import { apiRequest, getToken } from '../api'

const formatRupiah = n => 'Rp ' + Number(n || 0).toLocaleString('id-ID')
const formatTanggal = t => t ? new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'

export default function PesananMasuk() {
  const pindah = useNavigate()
  const [orders, setOrders] = useState([])

  function muatData() {
    apiRequest('/pesanan')
      .then(res => setOrders(Array.isArray(res.data) ? res.data : []))
      .catch(() => setOrders([]))
  }

  useEffect(() => {
    if (!getToken()) {
      pindah('/login')
      return
    }
    muatData()
  }, [pindah])

  async function ubahStatus(id, status) {
    try {
      await apiRequest(`/pesanan/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      })
      muatData()
    } catch (err) {
      alert(err.message || 'Gagal memperbarui status pesanan')
    }
  }

  return (
    <Layout>
      <div className="space-y-6">
        <header>
          <h1 className="font-headline-lg text-headline-lg text-on-surface">Pesanan Masuk</h1>
          <p className="font-body-md text-body-md text-on-surface-variant mt-1">
            Kelola pesanan dari katalog pembeli. Menandai pesanan <strong>Selesai</strong> otomatis mengurangi stok atau menandai ternak Terjual.
          </p>
        </header>

        <section className="overflow-hidden rounded-3xl bg-surface-container-lowest shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead className="bg-surface-container-low font-label-sm text-label-sm text-on-surface-variant">
                <tr>
                  <th className="px-5 py-3">Tanggal</th>
                  <th className="px-4 py-3">Pembeli</th>
                  <th className="px-4 py-3">Produk / Ternak</th>
                  <th className="px-4 py-3">Jumlah</th>
                  <th className="px-4 py-3">Total Harga</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Ubah Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container">
                {orders.map(o => (
                  <tr key={o._id} className="font-body-sm text-body-sm text-on-surface">
                    <td className="px-5 py-4 text-on-surface-variant">{formatTanggal(o.createdAt)}</td>
                    <td className="px-4 py-4">
                      <p className="font-semibold">{o.buyerName}</p>
                      <p className="text-xs text-on-surface-variant">{o.buyerWhatsapp}</p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-medium">{o.itemName}</p>
                      {o.itemCode && <p className="text-xs text-primary font-semibold">{o.itemCode}</p>}
                    </td>
                    <td className="px-4 py-4">{o.quantity}</td>
                    <td className="px-4 py-4 font-semibold">{formatRupiah(o.totalPrice)}</td>
                    <td className="px-4 py-4">
                      <span className="rounded-full px-3 py-1 font-label-sm text-label-sm font-semibold bg-surface-container">
                        {o.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <select
                        value={o.status}
                        onChange={e => ubahStatus(o._id, e.target.value)}
                        className="h-9 rounded-xl bg-surface-container-low px-2.5 text-sm outline-none cursor-pointer"
                      >
                        <option value="Baru">Baru</option>
                        <option value="Diproses">Diproses</option>
                        <option value="Selesai">Selesai</option>
                        <option value="Dibatalkan">Dibatalkan</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {orders.length === 0 && (
              <div className="p-10 text-center text-on-surface-variant">Belum ada pesanan masuk dari pembeli.</div>
            )}
          </div>
        </section>
      </div>
    </Layout>
  )
}
