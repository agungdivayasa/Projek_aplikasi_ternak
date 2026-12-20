const mongoose = require("mongoose");

const pesananSchema = new mongoose.Schema(
  {
    seller_id: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    itemType: { type: String, enum: ["ternak", "hasil"], required: true },
    itemId: { type: mongoose.Schema.Types.ObjectId, required: true },
    itemName: { type: String, required: true, trim: true },
    itemCode: { type: String, trim: true, default: "" },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, min: 0, default: 0 },
    totalPrice: { type: Number, min: 0, default: 0 },
    buyerName: { type: String, required: true, trim: true, maxlength: 100 },
    buyerWhatsapp: { type: String, required: true, trim: true, maxlength: 30 },
    notes: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["Baru", "Diproses", "Selesai", "Dibatalkan"],
      default: "Baru",
    },
  },
  { timestamps: true }
);

pesananSchema.index({ createdAt: -1 });
pesananSchema.index({ status: 1 });

module.exports = mongoose.model("Pesanan", pesananSchema);
