const mongoose = require('mongoose');

const predictionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true },
    category: { type: String },
    lastPurchasedAt: { type: Date, required: true },
    averageIntervalDays: { type: Number, required: true },
    predictedDepletionDate: { type: Date, required: true },
    confidenceScore: { type: Number, required: true, min: 0, max: 100 },
    suggestedQuantity: { type: Number, default: 1 },
    status: {
      type: String,
      enum: ['upcoming', 'due_soon', 'overdue'],
      default: 'upcoming',
    },
    dismissed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

predictionSchema.index({ userId: 1, predictedDepletionDate: 1 });
predictionSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model('Prediction', predictionSchema);
