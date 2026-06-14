const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  name: { type: String, required: true },
  brand: { type: String },
  category: { type: String },
  price: { type: Number, required: true },
  quantity: { type: Number, required: true, default: 1 },
  unit: { type: String },
  image: { type: String },
  reason: { type: String },
  alternatives: [
    {
      tier: String,
      name: String,
      brand: String,
      price: Number,
    },
  ],
});

const generatedCartSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    sessionId: { type: String },           // For guest users
    intent: { type: String, required: true },
    intentLabel: { type: String },
    rawQuery: { type: String, required: true },
    clarifications: [
      {
        question: String,
        answer: String,
      },
    ],
    items: [cartItemSchema],
    estimatedTotal: { type: Number, default: 0 },
    aiSummary: { type: String },
    status: {
      type: String,
      enum: ['draft', 'reviewed', 'checked_out', 'abandoned'],
      default: 'draft',
    },
    expiresAt: { type: Date, default: () => new Date(Date.now() + 24 * 60 * 60 * 1000) },
  },
  { timestamps: true }
);

generatedCartSchema.index({ userId: 1, status: 1 });
generatedCartSchema.index({ sessionId: 1 });
generatedCartSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('GeneratedCart', generatedCartSchema);
