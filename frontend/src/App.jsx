import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Splash from './pages/Splash'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import DaftarTernak from './pages/DaftarTernak'
import FormTernak from './pages/FormTernak'
import KesehatanTernak from './pages/KesehatanTernak'
import Pakan from './pages/Pakan'
import Keuangan from './pages/Keuangan'
import Laporan from './pages/Laporan'
import HasilTernak from './pages/HasilTernak'
import PesananMasuk from './pages/PesananMasuk'
import Pembeli from './pages/Pembeli'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Splash />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/ternak" element={<DaftarTernak />} />
        <Route path="/ternak/form" element={<FormTernak />} />
        <Route path="/kesehatan" element={<KesehatanTernak />} />
        <Route path="/pakan" element={<Pakan />} />
        <Route path="/keuangan" element={<Keuangan />} />
        <Route path="/laporan" element={<Laporan />} />
        <Route path="/hasil-ternak" element={<HasilTernak />} />
        <Route path="/pesanan" element={<PesananMasuk />} />
        <Route path="/pembeli" element={<Pembeli />} />
      </Routes>
    </BrowserRouter>
  )
}