const express = require('express');
const PurchaseHistory = require('../models/PurchaseHistory');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/history
router.get('/', requireAuth, async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [history, total] = await Promise.all([
      PurchaseHistory.find({ userId: req.user._id })
        .sort({ purchasedAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      PurchaseHistory.countDocuments({ userId: req.user._id }),
    ]);

    res.json({
      history,
      pagination: { page: parseInt(page), limit: parseInt(limit), total },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
