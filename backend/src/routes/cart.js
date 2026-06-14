const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { detectIntent, generateBasket, refineBasket } = require('../services/geminiService');
const GeneratedCart = require('../models/GeneratedCart');
const Product = require('../models/Product');
const { optionalAuth } = require('../middleware/auth');

const router = express.Router();

/**
 * Safe product lookup — never throws, always returns null on failure.
 * Avoids crashing when $text index isn't ready on Atlas.
 */
function findProduct(item, catalog) {
  // 1. Match by productId if provided
  if (item.productId) {
    const byId = catalog.find(p => p._id.toString() === item.productId.toString());
    if (byId) return byId;
  }

  const nameLower = (item.name || '').toLowerCase();

  // 2. Exact name match from in-memory catalog (no DB query needed)
  const exact = catalog.find(p => p.name.toLowerCase() === nameLower);
  if (exact) return exact;

  // 3. Partial name match — first word of item name
  const firstWord = nameLower.split(' ')[0];
  if (firstWord.length >= 3) {
    const partial = catalog.find(p =>
      p.name.toLowerCase().includes(firstWord) ||
      (p.tags || []).some(t => t.toLowerCase().includes(firstWord))
    );
    if (partial) return partial;
  }

  // 4. Category match as last resort
  if (item.category) {
    const byCategory = catalog.find(p =>
      p.category.toLowerCase() === item.category.toLowerCase()
    );
    if (byCategory) return byCategory;
  }

  return null;
}

/**
 * POST /api/generate-cart
 */
router.post('/generate-cart', optionalAuth, async (req, res) => {
  try {
    const { query, clarifications = [] } = req.body;

    if (!query || typeof query !== 'string' || query.trim().length < 2) {
      return res.status(400).json({ error: 'A valid query is required' });
    }

    // Step 1: Detect intent
    const intentResult = await detectIntent(query);

    // Step 2: Ask clarifying questions if needed
    if (intentResult.needsClarification && clarifications.length === 0) {
      return res.status(200).json({
        status: 'needs_clarification',
        intent: intentResult,
        clarificationQuestions: intentResult.clarificationQuestions,
      });
    }

    // Step 3: Build context
    const context = { ...intentResult.extractedContext, rawQuery: query };
    for (const c of clarifications) {
      const q = (c.question || '').toLowerCase();
      if (q.includes('family') || q.includes('member') || q.includes('guests') || q.includes('people')) {
        const num = parseInt(c.answer);
        if (!isNaN(num)) context.familySize = num;
      }
      if (q.includes('budget')) context.budget = c.answer;
      if (q.includes('dietary') || q.includes('preference')) context.dietary = c.answer;
    }

    // Step 4: Fetch full product catalog into memory once
    const productCatalog = await Product.find({ inStock: true }).lean();

    if (productCatalog.length === 0) {
      return res.status(500).json({
        error: 'Product catalog is empty. Please run: cd backend && npm run seed',
      });
    }

    // Step 5: Generate basket via Gemini (or mock)
    const basketResult = await generateBasket(intentResult, context, productCatalog);

    // Step 6: Enrich items — all lookups done in-memory, no extra DB queries
    const enrichedItems = (basketResult.products || []).map((item) => {
      const product = findProduct(item, productCatalog);

      return {
        productId: product?._id || null,
        name: product?.name || item.name,
        brand: product?.brand || item.brand || '',
        category: product?.category || item.category || '',
        price: product?.price ?? item.price ?? 0,
        quantity: item.quantity || 1,
        unit: product?.unit || item.unit || '',
        image: product?.image || '',
        reason: item.reason || '',
        alternatives: item.alternatives || product?.alternatives || [],
      };
    });

    const estimatedTotal = enrichedItems.reduce(
      (sum, item) => sum + (item.price * item.quantity),
      0
    );

    // Step 7: Save cart to DB
    const cart = await GeneratedCart.create({
      userId: req.user?._id || null,
      sessionId: req.user ? null : uuidv4(),
      intent: basketResult.intent || intentResult.intent,
      intentLabel: basketResult.intentLabel || intentResult.intentLabel,
      rawQuery: query,
      clarifications,
      items: enrichedItems,
      estimatedTotal,
      aiSummary: basketResult.aiSummary || '',
      status: 'draft',
    });

    return res.status(201).json({
      status: 'basket_generated',
      cartId: cart._id,
      intent: cart.intent,
      intentLabel: cart.intentLabel,
      aiSummary: cart.aiSummary,
      items: cart.items,
      estimatedTotal: cart.estimatedTotal,
    });

  } catch (err) {
    console.error('[generate-cart] ERROR:', err.message);
    console.error(err.stack);
    return res.status(500).json({ error: err.message || 'Failed to generate cart' });
  }
});

/**
 * POST /api/refine-cart
 */
router.post('/refine-cart', optionalAuth, async (req, res) => {
  try {
    const { cartId, feedback } = req.body;
    if (!cartId || !feedback)
      return res.status(400).json({ error: 'cartId and feedback are required' });

    const cart = await GeneratedCart.findById(cartId);
    if (!cart) return res.status(404).json({ error: 'Cart not found' });

    const productCatalog = await Product.find({ inStock: true }).lean();
    const refined = await refineBasket(cart, feedback, productCatalog);

    cart.items = refined.items || cart.items;
    cart.aiSummary = refined.aiSummary || cart.aiSummary;
    cart.estimatedTotal = cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    await cart.save();

    return res.json({
      cartId: cart._id,
      items: cart.items,
      estimatedTotal: cart.estimatedTotal,
      aiSummary: cart.aiSummary,
    });
  } catch (err) {
    console.error('[refine-cart] ERROR:', err.message);
    return res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/cart/:cartId
 */
router.get('/cart/:cartId', optionalAuth, async (req, res) => {
  try {
    const cart = await GeneratedCart.findById(req.params.cartId).lean();
    if (!cart) return res.status(404).json({ error: 'Cart not found' });
    return res.json(cart);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
