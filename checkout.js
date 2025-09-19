const express = require('express');
const db = require('../db');
const Stripe = require('stripe');
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', { apiVersion: '2024-11-15' });

const router = express.Router();

router.post('/', async (req, res) => {
  try {
    const { items } = req.body;
    const userId = req.user ? req.user.id : null;
    if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ error: 'Carrinho vazio' });

    const ids = items.map(i => `'${i.product_id}'`).join(',');
    const { rows: prods } = await db.query(`SELECT id, price_cents, title FROM products WHERE id IN (${ids})`);
    let total = 0;
    const orderItems = [];
    for (const it of items) {
      const p = prods.find(x => x.id === it.product_id);
      if (!p) return res.status(400).json({ error: `Produto ${it.product_id} não encontrado` });
      const qty = Number(it.quantity) || 1;
      total += p.price_cents * qty;
      orderItems.push({ product_id: p.id, quantity: qty, unit_price_cents: p.price_cents });
    }

    const { rows } = await db.query(
      `INSERT INTO orders (user_id, total_cents, status) VALUES ($1,$2,$3) RETURNING *`,
      [userId, total, 'pending']
    );
    const order = rows[0];

    for (const oi of orderItems) {
      await db.query(
        `INSERT INTO order_items (order_id, product_id, quantity, unit_price_cents) VALUES ($1,$2,$3,$4)`,
        [order.id, oi.product_id, oi.quantity, oi.unit_price_cents]
      );
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: total,
      currency: 'usd',
      metadata: { order_id: order.id },
    });

    await db.query(`UPDATE orders SET payment_intent_id = $1 WHERE id = $2`, [paymentIntent.id, order.id]);

    res.json({ clientSecret: paymentIntent.client_secret, orderId: order.id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro no checkout' });
  }
});

module.exports = router;
