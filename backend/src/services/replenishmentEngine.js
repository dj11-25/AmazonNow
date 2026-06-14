/**
 * Replenishment Engine
 * Analyzes purchase history to predict when items will run out.
 * Uses a simple, explainable algorithm — no ML required.
 */

const PurchaseHistory = require('../models/PurchaseHistory');
const Prediction = require('../models/Prediction');
const Product = require('../models/Product');

/**
 * Calculate average interval between purchases of the same product for a user.
 * @param {Array} purchases - sorted array of purchase dates (oldest first)
 * @returns {number} average interval in days
 */
function calculateAverageInterval(purchases) {
  if (purchases.length < 2) return null;

  const intervals = [];
  for (let i = 1; i < purchases.length; i++) {
    const diff =
      (new Date(purchases[i]) - new Date(purchases[i - 1])) / (1000 * 60 * 60 * 24);
    intervals.push(diff);
  }

  const avg = intervals.reduce((sum, v) => sum + v, 0) / intervals.length;
  return Math.round(avg);
}

/**
 * Calculate confidence score based on:
 * - Number of historical purchases (more = higher confidence)
 * - Consistency of interval (lower variance = higher confidence)
 */
function calculateConfidence(purchases, averageInterval) {
  if (purchases.length < 2) return 40;

  const count = purchases.length;
  const countScore = Math.min(count * 10, 40); // up to 40 points for purchase count

  // Calculate variance
  const intervals = [];
  for (let i = 1; i < purchases.length; i++) {
    const diff =
      (new Date(purchases[i]) - new Date(purchases[i - 1])) / (1000 * 60 * 60 * 24);
    intervals.push(diff);
  }
  const mean = intervals.reduce((s, v) => s + v, 0) / intervals.length;
  const variance = intervals.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / intervals.length;
  const stdDev = Math.sqrt(variance);
  const variabilityRatio = stdDev / (mean || 1);

  // Lower variability = higher consistency score
  const consistencyScore = Math.max(0, 60 - variabilityRatio * 30); // up to 60 points

  return Math.min(Math.round(countScore + consistencyScore), 98);
}

/**
 * Determine status based on days until depletion.
 */
function getStatus(daysUntilDepletion) {
  if (daysUntilDepletion <= 0) return 'overdue';
  if (daysUntilDepletion <= 5) return 'due_soon';
  return 'upcoming';
}

/**
 * Main function: compute predictions for a user.
 */
async function computePredictions(userId) {
  // Get all purchase history for this user
  const history = await PurchaseHistory.find({ userId })
    .sort({ purchasedAt: 1 })
    .lean();

  if (!history.length) return [];

  // Group purchases by productId
  const productPurchases = {};
  for (const record of history) {
    for (const item of record.items) {
      const pid = item.productId.toString();
      if (!productPurchases[pid]) {
        productPurchases[pid] = {
          productId: item.productId,
          productName: item.productName,
          category: item.category,
          dates: [],
          quantities: [],
        };
      }
      productPurchases[pid].dates.push(record.purchasedAt);
      productPurchases[pid].quantities.push(item.quantity);
    }
  }

  const predictions = [];
  const today = new Date();

  for (const [pid, data] of Object.entries(productPurchases)) {
    const { dates, quantities, productId, productName, category } = data;

    // Need at least 2 purchases to predict
    if (dates.length < 1) continue;

    // Look up product for consumption metadata
    const product = await Product.findById(productId).lean();
    if (!product || !product.replenishable) continue;

    // Calculate interval
    let avgInterval = calculateAverageInterval(dates);
    if (!avgInterval) {
      // Use product's default cycle if only 1 purchase
      avgInterval = product.averageConsumptionDays || product.reorderCycleDays || 30;
    }

    const lastPurchaseDate = new Date(Math.max(...dates.map((d) => new Date(d))));
    const daysSinceLastPurchase = (today - lastPurchaseDate) / (1000 * 60 * 60 * 24);
    const daysUntilDepletion = Math.round(avgInterval - daysSinceLastPurchase);

    const confidence = calculateConfidence(dates, avgInterval);

    // Only surface items with confidence above threshold
    if (confidence < (product.confidenceThreshold || 60)) continue;

    const predictedDepletionDate = new Date(
      lastPurchaseDate.getTime() + avgInterval * 24 * 60 * 60 * 1000
    );

    const avgQuantity =
      quantities.reduce((s, v) => s + v, 0) / quantities.length;

    predictions.push({
      userId,
      productId,
      productName,
      category,
      lastPurchasedAt: lastPurchaseDate,
      averageIntervalDays: avgInterval,
      predictedDepletionDate,
      confidenceScore: confidence,
      suggestedQuantity: Math.ceil(avgQuantity),
      status: getStatus(daysUntilDepletion),
    });
  }

  // Sort: overdue → due_soon → upcoming
  const statusOrder = { overdue: 0, due_soon: 1, upcoming: 2 };
  predictions.sort((a, b) => {
    const statusDiff = statusOrder[a.status] - statusOrder[b.status];
    if (statusDiff !== 0) return statusDiff;
    return new Date(a.predictedDepletionDate) - new Date(b.predictedDepletionDate);
  });

  // Upsert predictions into DB
  for (const pred of predictions) {
    await Prediction.findOneAndUpdate(
      { userId: pred.userId, productId: pred.productId },
      { ...pred, dismissed: false },
      { upsert: true, new: true }
    );
  }

  return predictions;
}

/**
 * Get current predictions for a user (from DB, refresh if stale).
 */
async function getPredictions(userId) {
  const existing = await Prediction.find({ userId, dismissed: false })
    .sort({ status: 1, predictedDepletionDate: 1 })
    .populate('productId', 'name image price unit brand rating')
    .lean();

  // If we have predictions updated in the last hour, return them
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const isStale = existing.length === 0 || existing.some((p) => new Date(p.updatedAt) < oneHourAgo);

  if (isStale) {
    await computePredictions(userId);
    return Prediction.find({ userId, dismissed: false })
      .sort({ status: 1, predictedDepletionDate: 1 })
      .populate('productId', 'name image price unit brand rating')
      .lean();
  }

  return existing;
}

module.exports = { computePredictions, getPredictions, calculateConfidence };
