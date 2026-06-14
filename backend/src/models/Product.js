const mongoose = require('mongoose');

const alternativeSchema = new mongoose.Schema({
  tier: { type: String, enum: ['budget', 'standard', 'premium'], required: true },
  name: { type: String, required: true },
  brand: { type: String },
  price: { type: Number, required: true },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
});

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    brand: { type: String, required: true, trim: true },
    category: { type: String, required: true },
    subcategory: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    unit: { type: String, required: true },        // e.g. "1kg", "500ml", "pack of 6"
    rating: { type: Number, default: 4.0, min: 1, max: 5 },
    reviewCount: { type: Number, default: 0 },
    image: { type: String, default: '' },
    tags: [{ type: String }],
    inStock: { type: Boolean, default: true },
    stockCount: { type: Number, default: 100 },
    description: { type: String, default: '' },

    // Replenishment metadata
    replenishable: { type: Boolean, default: false },
    averageConsumptionDays: { type: Number, default: 30 },
    reorderCycleDays: { type: Number, default: 30 },
    confidenceThreshold: { type: Number, default: 80 },

    // Alternative tiers
    alternatives: [alternativeSchema],

    // AI matching metadata
    intentTags: [{ type: String }],   // e.g. ["monthly_groceries", "guests_arriving"]
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', brand: 'text', tags: 'text' });
productSchema.index({ category: 1 });
productSchema.index({ intentTags: 1 });

module.exports = mongoose.model('Product', productSchema);
