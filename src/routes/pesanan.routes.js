const express = require("express");
const { protect } = require("../middleware/auth");
const Pesanan = require("../models/Pesanan");
const Livestock = require("../models/Livestock");
const HasilTernak = require("../models/HasilTernak");

const router = express.Router();
router.use(protect);

// GET /api/v1/pesanan
router.get("/", async (req, res, next) => {
  try {
    const items = await Pesanan.find({
      $or: [{ seller_id: req.user.id }, { seller_id: { $exists: false } }],
    })
      .sort({ createdAt: -1 })
      .lean();
    res.status(200).json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

// PUT /api/v1/pesanan/:id/status
router.put("/:id/status", async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!["Baru", "Diproses", "Selesai", "Dibatalkan"].includes(status)) {
      return res.status(400).json({ success: false, message: "Status pesanan tidak valid" });
    }
    const order = await Pesanan.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: "Pesanan tidak ditemukan" });

    const prevStatus = order.status;
    order.status = status;

    // Jika baru ditandai Selesai, kurangi stok atau ubah status ternak menjadi terjual
    if (status === "Selesai" && prevStatus !== "Selesai") {
      if (order.itemType === "ternak") {
        const ternak = await Livestock.findById(order.itemId);
        if (ternak) {
          if (ternak.species === "ikan" || ternak.species === "bibit ikan" || ternak.trackingMode === "batch") {
            const sisa = Math.max(0, ternak.quantity - order.quantity);
            if (sisa === 0) {
              ternak.status = "sold";
              ternak.isPosted = false;
            } else {
              ternak.quantity = sisa;
            }
          } else {
            ternak.status = "sold";
            ternak.isPosted = false;
          }
          await ternak.save();
        }
      } else if (order.itemType === "hasil") {
        const hasil = await HasilTernak.findById(order.itemId);
        if (hasil) {
          hasil.stok = Math.max(0, hasil.stok - order.quantity);
          hasil.riwayatStok.unshift({
            tipe: "kurangi",
            jumlah: order.quantity,
            keterangan: `Terjual ke ${order.buyerName}`,
          });
          await hasil.save();
        }
      }
    }

    await order.save();
    res.status(200).json({ success: true, message: "Status pesanan diperbarui", data: order });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
