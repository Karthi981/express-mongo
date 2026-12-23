import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, index: true },
  description: { type: String, default: "" },
  pricePaise: { type: Number, required: true, min: 0 },
  stock: { type: Number, required: true, min: 0, default: 0 },
  category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

productSchema.index({ category: 1, isActive: 1, pricePaise: 1 });

export default mongoose.model("Product", productSchema);
