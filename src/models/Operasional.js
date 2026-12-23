const mongoose = require("mongoose");

const operasionalSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    tipe: { type: String, enum: ["kesehatan", "pakan", "transaksi"], required: true },
    data: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

operasionalSchema.index({ user_id: 1, tipe: 1, createdAt: -1 });

module.exports = mongoose.model("Operasional", operasionalSchema);
