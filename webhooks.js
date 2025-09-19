const express = require('express');
const bodyParser = require('body-parser');
const Stripe = require('stripe');
const db = require('../db');

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', { apiVersion: '2024-11-15' });
const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

const router = express.Router();

router.post('/stripe', bodyParser.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;
  try {
    if (endpointSecret) {
      event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
    } else {
      event = JSON.parse(req.body.toString());
    }
  } catch (err) {
    console.error('Webhook signature verification failed.', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  switch (event.type) {
    case 'payment_intent.succeeded':
      {
        const pi = event.data.object;
        const orderId = pi.metadata?.order_id;
        if (orderId) {
          await db.query('UPDATE orders SET status=$1 WHERE id=$2', ['paid', orderId]);
          console.log(`Order ${orderId} marcado como paid`);
        }
      }
      break;
    case 'payment_intent.payment_failed':
      {
        const pi = event.data.object;
        const orderId = pi.metadata?.order_id;
        if (orderId) {
          await db.query('UPDATE orders SET status=$1 WHERE id=$2', ['payment_failed', orderId]);
        }
      }
      break;
    default:
      console.log(`Unhandled event type ${event.type}`);
  }

  res.json({ received: true });
});

module.exports = router;
