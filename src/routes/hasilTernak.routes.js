const express = require("express");
const { protect } = require("../middleware/auth");
const HasilTernak = require("../models/HasilTernak");

const router = express.Router();
router.use(protect);

// GET /api/v1/hasil-ternak
router.get("/", async (req, res, next) => {
  try {
    const items = await HasilTernak.find({ user_id: req.user.id }).sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/hasil-ternak
router.post("/", async (req, res, next) => {
  try {
    const { nama, kategori, stok, satuan, harga, foto, deskripsi, tanggalPanen, isPosted } = req.body;
    if (!nama || !String(nama).trim()) {
      return res.status(400).json({ success: false, message: "Nama produk wajib diisi" });
    }
    const jumlahStok = Number(stok) || 0;
    const item = await HasilTernak.create({
      user_id: req.user.id,
      nama: String(nama).trim(),
      kategori: kategori || "Telur Ayam",
      stok: Math.max(0, jumlahStok),
      satuan: satuan || "butir",
      harga: Number(harga) || 0,
      foto: Array.isArray(foto) ? foto : foto ? [foto] : [],
      deskripsi: deskripsi || "",
      tanggalPanen: tanggalPanen || new Date(),
      isPosted: Boolean(isPosted),
      riwayatStok: jumlahStok > 0 ? [{ tipe: "tambah", jumlah: jumlahStok, keterangan: "Stok awal" }] : [],
    });
    res.status(201).json({ success: true, message: "Hasil ternak berhasil ditambahkan", data: item });
  } catch (err) {
    next(err);
  }
});

// PUT /api/v1/hasil-ternak/:id
router.put("/:id", async (req, res, next) => {
  try {
    const item = await HasilTernak.findOne({ _id: req.params.id, user_id: req.user.id });
    if (!item) return res.status(404).json({ success: false, message: "Produk tidak ditemukan" });

    const fields = ["nama", "kategori", "stok", "satuan", "harga", "foto", "deskripsi", "tanggalPanen", "isPosted"];
    for (const f of fields) {
      if (req.body[f] !== undefined) item[f] = req.body[f];
    }
    await item.save();
    res.status(200).json({ success: true, message: "Hasil ternak diperbarui", data: item });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/hasil-ternak/:id/stok (tambah / kurangi stok dengan riwayat)
router.post("/:id/stok", async (req, res, next) => {
  try {
    const { tipe, jumlah, keterangan } = req.body;
    const qty = Number(jumlah);
    if (!["tambah", "kurangi"].includes(tipe) || !qty || qty <= 0) {
      return res.status(400).json({ success: false, message: "Tipe dan jumlah stok tidak valid" });
    }
    const item = await HasilTernak.findOne({ _id: req.params.id, user_id: req.user.id });
    if (!item) return res.status(404).json({ success: false, message: "Produk tidak ditemukan" });

    if (tipe === "kurangi" && item.stok < qty) {
      return res.status(400).json({ success: false, message: "Stok tidak mencukupi untuk dikurangi" });
    }
    item.stok = tipe === "tambah" ? item.stok + qty : item.stok - qty;
    item.riwayatStok.unshift({ tipe, jumlah: qty, keterangan: keterangan || "" });
    await item.save();
    res.status(200).json({ success: true, message: "Stok berhasil diperbarui", data: item });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/v1/hasil-ternak/:id
router.delete("/:id", async (req, res, next) => {
  try {
    const item = await HasilTernak.findOneAndDelete({ _id: req.params.id, user_id: req.user.id });
    if (!item) return res.status(404).json({ success: false, message: "Produk tidak ditemukan" });
    res.status(200).json({ success: true, message: "Produk berhasil dihapus" });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
