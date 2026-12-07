export const kunciPakan = 'ternakku.stok-pakan'
export const kunciTransaksi = 'ternakku.transaksi-keuangan'

const hariIni = () => new Date().toISOString().slice(0, 10)

export const pakanAwal = []

export const transaksiAwal = []

export function bacaData(kunci, dataAwal) {
  try {
    const tersimpan = window.localStorage.getItem(kunci)
    if (!tersimpan) return dataAwal
    const hasil = JSON.parse(tersimpan)
    return Array.isArray(hasil) ? hasil : dataAwal
  } catch (error) {
    console.error(`Gagal membaca ${kunci}:`, error)
    return dataAwal
  }
}

export function simpanData(kunci, data) {
  window.localStorage.setItem(kunci, JSON.stringify(data))
}

export const formatRupiah = nilai => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(nilai || 0)

export const formatTanggal = tanggal => new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
}).format(new Date(`${tanggal}T00:00:00`))

export const bulanSekarang = () => new Date().toISOString().slice(0, 7)