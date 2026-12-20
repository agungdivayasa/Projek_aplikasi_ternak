const mongoose = require("mongoose");

const riwayatStokSchema = new mongoose.Schema(
  {
    tipe: { type: String, enum: ["tambah", "kurangi"], required: true },
    jumlah: { type: Number, required: true, min: 1 },
    keterangan: { type: String, trim: true, default: "" },
    tanggal: { type: Date, default: Date.now },
  },
  { _id: false }
);

const hasilTernakSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    nama: { type: String, required: true, trim: true, maxlength: 100 },
    kategori: { type: String, required: true, trim: true, default: "Telur Ayam" },
    stok: { type: Number, required: true, min: 0, default: 0 },
    satuan: { type: String, required: true, trim: true, default: "butir" },
    harga: { type: Number, min: 0, default: 0 },
    foto: { type: [String], default: [] },
    deskripsi: { type: String, trim: true, default: "" },
    tanggalPanen: { type: Date, default: Date.now },
    isPosted: { type: Boolean, default: false },
    riwayatStok: { type: [riwayatStokSchema], default: [] },
  },
  { timestamps: true }
);

hasilTernakSchema.index({ user_id: 1, createdAt: -1 });
hasilTernakSchema.index({ isPosted: 1, stok: 1 });

module.exports = mongoose.model("HasilTernak", hasilTernakSchema);
