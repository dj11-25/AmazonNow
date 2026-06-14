const mongoose = require('mongoose');

const purchaseItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  productName: { type: String, required: true },
  category: { type: String },
  quantity: { type: Number, required: true },
  price: { type: Number, required: true },
  unit: { type: String },
});

const purchaseHistorySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    orderId: { type: String, required: true },
    items: [purchaseItemSchema],
    totalAmount: { type: Number, required: true },
    purchasedAt: { type: Date, default: Date.now },
    source: { type: String, enum: ['intent', 'manual', 'replenishment'], default: 'manual' },
  },
  { timestamps: true }
);

purchaseHistorySchema.index({ userId: 1, purchasedAt: -1 });

module.exports = mongoose.model('PurchaseHistory', purchaseHistorySchema);
