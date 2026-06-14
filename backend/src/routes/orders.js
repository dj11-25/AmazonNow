const express = require('express');
const { v4: uuidv4 } = require('uuid');
const Order = require('../models/Order');
const GeneratedCart = require('../models/GeneratedCart');
const PurchaseHistory = require('../models/PurchaseHistory');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// POST /api/checkout  (alias: POST /api/orders)
router.post('/checkout', requireAuth, async (req, res) => {
  try {
    const { cartId, deliveryAddress, paymentMethod = 'cod' } = req.body;
    if (!cartId) return res.status(400).json({ error: 'cartId is required' });

    const cart = await GeneratedCart.findById(cartId);
    if (!cart) return res.status(404).json({ error: 'Cart not found' });

    const subtotal = cart.estimatedTotal || 0;
    const deliveryFee = subtotal > 499 ? 0 : 40;
    const totalAmount = subtotal + deliveryFee;

    const orderId = `ORD-${Date.now()}-${uuidv4().slice(0, 6).toUpperCase()}`;
    const estimatedDelivery = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 hours from now

    const order = await Order.create({
      userId: req.user._id,
      orderId,
      cartId: cart._id,
      items: cart.items.map((i) => ({
        productId: i.productId,
        name: i.name,
        brand: i.brand,
        price: i.price,
        quantity: i.quantity,
        unit: i.unit,
        image: i.image,
      })),
      subtotal,
      deliveryFee,
      totalAmount,
      deliveryAddress: deliveryAddress || req.user.address || {},
      paymentMethod,
      paymentStatus: paymentMethod === 'cod' ? 'pending' : 'paid',
      orderStatus: 'placed',
      estimatedDelivery,
      source: 'intent',
      intentSummary: cart.aiSummary,
    });

    // Update cart status
    cart.status = 'checked_out';
    await cart.save();

    // Save to purchase history for replenishment engine
    await PurchaseHistory.create({
      userId: req.user._id,
      orderId,
      items: cart.items.map((i) => ({
        productId: i.productId,
        productName: i.name,
        category: i.category,
        quantity: i.quantity,
        price: i.price,
        unit: i.unit,
      })),
      totalAmount,
      source: 'intent',
    });

    res.status(201).json({
      orderId: order.orderId,
      orderStatus: order.orderStatus,
      estimatedDelivery: order.estimatedDelivery,
      totalAmount: order.totalAmount,
      deliveryFee: order.deliveryFee,
      subtotal: order.subtotal,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/orders  — list user orders
router.get('/', requireAuth, async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();
    res.json({ orders });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/orders/:orderId
router.get('/:orderId', requireAuth, async (req, res) => {
  try {
    const order = await Order.findOne({
      orderId: req.params.orderId,
      userId: req.user._id,
    }).lean();
    if (!order) return res.status(404).json({ error: 'Order not found' });
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
