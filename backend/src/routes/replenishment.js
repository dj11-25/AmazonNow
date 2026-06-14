const express = require('express');
const { getPredictions, computePredictions } = require('../services/replenishmentEngine');
const Prediction = require('../models/Prediction');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/replenishment  — get predictions for logged-in user
router.get('/', requireAuth, async (req, res) => {
  try {
    const predictions = await getPredictions(req.user._id);
    res.json({ predictions });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/replenishment/refresh  — force recompute
router.post('/refresh', requireAuth, async (req, res) => {
  try {
    const predictions = await computePredictions(req.user._id);
    res.json({ predictions, refreshed: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/replenishment/dismiss/:predictionId
router.post('/dismiss/:predictionId', requireAuth, async (req, res) => {
  try {
    const pred = await Prediction.findOneAndUpdate(
      { _id: req.params.predictionId, userId: req.user._id },
      { dismissed: true },
      { new: true }
    );
    if (!pred) return res.status(404).json({ error: 'Prediction not found' });
    res.json({ dismissed: true, predictionId: pred._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
