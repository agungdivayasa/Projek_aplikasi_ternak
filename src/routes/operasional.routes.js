const express = require("express");
const { protect } = require("../middleware/auth");
const Operasional = require("../models/Operasional");

const router = express.Router();
router.use(protect);

// GET /api/v1/operasional?tipe=pakan|transaksi|kesehatan
router.get("/", async (req, res, next) => {
  try {
    const filter = { user_id: req.user.id };
    if (req.query.tipe) filter.tipe = String(req.query.tipe);
    const items = await Operasional.find(filter).sort({ createdAt: -1 }).lean();
    res.status(200).json({
      success: true,
      data: items.map(item => ({ _id: item._id, tipe: item.tipe, ...item.data })),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/operasional
router.post("/", async (req, res, next) => {
  try {
    const { tipe, ...rest } = req.body;
    if (!["kesehatan", "pakan", "transaksi"].includes(tipe)) {
      return res.status(400).json({ success: false, message: "Tipe operasional tidak valid" });
    }
    const item = await Operasional.create({
      user_id: req.user.id,
      tipe,
      data: rest,
    });
    res.status(201).json({
      success: true,
      message: "Data operasional berhasil disimpan",
      data: { _id: item._id, tipe: item.tipe, ...item.data },
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/v1/operasional/:id
router.put("/:id", async (req, res, next) => {
  try {
    const { tipe, ...rest } = req.body;
    const item = await Operasional.findOne({ _id: req.params.id, user_id: req.user.id });
    if (!item) return res.status(404).json({ success: false, message: "Data tidak ditemukan" });
    item.data = { ...item.data, ...rest };
    await item.save();
    res.status(200).json({
      success: true,
      message: "Data operasional diperbarui",
      data: { _id: item._id, tipe: item.tipe, ...item.data },
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/v1/operasional/:id
router.delete("/:id", async (req, res, next) => {
  try {
    const item = await Operasional.findOneAndDelete({ _id: req.params.id, user_id: req.user.id });
    if (!item) return res.status(404).json({ success: false, message: "Data tidak ditemukan" });
    res.status(200).json({ success: true, message: "Data operasional dihapus" });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
