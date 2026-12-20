const express = require("express");
const Livestock = require("../models/Livestock");
const HasilTernak = require("../models/HasilTernak");
const Pesanan = require("../models/Pesanan");

const router = express.Router();

// Field aman untuk publik (tidak ada data keuangan, modal, karyawan, atau catatan internal)
const PUBLIC_LIVESTOCK_FIELDS =
  "_id species trackingMode code name breed sex quantity birthDate currentWeightKg weightDate vaccineDate vaccineType averageSize stockDate sellingPrice photos postDescription createdAt";

const PUBLIC_HASIL_FIELDS =
  "_id nama kategori stok satuan harga foto deskripsi tanggalPanen createdAt";

// GET /api/v1/public/livestock (hanya yang diposting, sehat, active, stok > 0)
router.get("/livestock", async (req, res, next) => {
  try {
    const filter = {
      isPosted: true,
      healthStatus: "sehat",
      status: "active",
      quantity: { $gt: 0 },
    };
    if (req.query.species) filter.species = String(req.query.species).toLowerCase();
    if (req.query.search) {
      const q = String(req.query.search).trim();
      filter.$or = [
        { code: { $regex: q, $options: "i" } },
        { name: { $regex: q, $options: "i" } },
        { breed: { $regex: q, $options: "i" } },
        { species: { $regex: q, $options: "i" } },
      ];
    }
    const items = await Livestock.find(filter)
      .select(PUBLIC_LIVESTOCK_FIELDS)
      .sort({ createdAt: -1 })
      .lean();
    res.status(200).json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/public/livestock/:id (hanya jika memenuhi syarat publik)
router.get("/livestock/:id", async (req, res, next) => {
  try {
    const item = await Livestock.findOne({
      _id: req.params.id,
      isPosted: true,
      healthStatus: "sehat",
      status: "active",
      quantity: { $gt: 0 },
    })
      .select(PUBLIC_LIVESTOCK_FIELDS)
      .lean();
    if (!item) {
      return res.status(404).json({ success: false, message: "Ternak tidak tersedia di katalog" });
    }
    res.status(200).json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/public/hasil-ternak (hanya yang diposting dan stok > 0)
router.get("/hasil-ternak", async (req, res, next) => {
  try {
    const filter = { isPosted: true, stok: { $gt: 0 } };
    if (req.query.search) {
      const q = String(req.query.search).trim();
      filter.$or = [
        { nama: { $regex: q, $options: "i" } },
        { kategori: { $regex: q, $options: "i" } },
      ];
    }
    const items = await HasilTernak.find(filter)
      .select(PUBLIC_HASIL_FIELDS)
      .sort({ createdAt: -1 })
      .lean();
    res.status(200).json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/public/orders (buat pesanan baru dengan validasi stok server-side)
router.post("/orders", async (req, res, next) => {
  try {
    const { itemType, itemId, quantity, buyerName, buyerWhatsapp, notes } = req.body;
    const qty = Number(quantity) || 1;

    if (!["ternak", "hasil"].includes(itemType) || !itemId) {
      return res.status(400).json({ success: false, message: "Item pesanan tidak valid" });
    }
    if (!buyerName || !String(buyerName).trim() || !buyerWhatsapp || !String(buyerWhatsapp).trim()) {
      return res.status(400).json({ success: false, message: "Nama dan nomor WhatsApp wajib diisi" });
    }
    if (qty < 1) {
      return res.status(400).json({ success: false, message: "Jumlah pesanan minimal 1" });
    }

    let sellerId;
    let itemName = "";
    let itemCode = "";
    let unitPrice = 0;

    if (itemType === "ternak") {
      const ternak = await Livestock.findOne({
        _id: itemId,
        isPosted: true,
        healthStatus: "sehat",
        status: "active",
        quantity: { $gt: 0 },
      }).lean();
      if (!ternak) {
        return res.status(400).json({ success: false, message: "Ternak tidak lagi tersedia" });
      }
      if (qty > ternak.quantity) {
        return res.status(400).json({ success: false, message: `Stok hanya tersedia ${ternak.quantity}` });
      }
      sellerId = ternak.user_id;
      itemName = ternak.name || ternak.breed || ternak.species;
      itemCode = ternak.code || "";
      unitPrice = ternak.sellingPrice || 0;
    } else {
      const hasil = await HasilTernak.findOne({
        _id: itemId,
        isPosted: true,
        stok: { $gt: 0 },
      }).lean();
      if (!hasil) {
        return res.status(400).json({ success: false, message: "Produk hasil ternak tidak lagi tersedia" });
      }
      if (qty > hasil.stok) {
        return res.status(400).json({ success: false, message: `Stok hanya tersedia ${hasil.stok} ${hasil.satuan}` });
      }
      sellerId = hasil.user_id;
      itemName = hasil.nama;
      unitPrice = hasil.harga || 0;
    }

    const order = await Pesanan.create({
      seller_id: sellerId,
      itemType,
      itemId,
      itemName,
      itemCode,
      quantity: qty,
      unitPrice,
      totalPrice: unitPrice * qty,
      buyerName: String(buyerName).trim(),
      buyerWhatsapp: String(buyerWhatsapp).trim(),
      notes: notes ? String(notes).trim() : "",
      status: "Baru",
    });

    res.status(201).json({ success: true, message: "Pesanan berhasil dikirim!", data: order });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
