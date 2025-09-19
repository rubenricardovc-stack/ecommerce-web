const express = require('express');
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);
router.use(requireAdmin);

router.post('/products', async (req, res) => {
  try {
    const { title, slug, description, price_cents, stock, sku, active, image_url, seller_location, seller_phone } = req.body;
    if (!title || !slug || typeof price_cents !== 'number') return res.status(400).json({ error: 'Dados insuficientes' });
    const { rows } = await db.query(
      `INSERT INTO products (title, slug, description, price_cents, stock, sku, active, image_url, seller_location, seller_phone)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [title, slug, description || null, price_cents, stock || 0, sku || null, active !== false, image_url || null, seller_location || null, seller_phone || null]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Slug já existe' });
    console.error(err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

router.put('/products/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const fields = ['title','slug','description','price_cents','stock','sku','active','image_url','seller_location','seller_phone'];
    const updates = [];
    const params = [];
    fields.forEach(f => {
      if (f in req.body) {
        params.push(req.body[f]);
        updates.push(`${f} = $${params.length}`);
      }
    });
    if (!updates.length) return res.status(400).json({ error: 'Nenhum campo para atualizar' });
    params.push(id);
    const q = `UPDATE products SET ${updates.join(',')}, updated_at = now() WHERE id = $${params.length} RETURNING *`;
    const { rows } = await db.query(q, params);
    if (!rows[0]) return res.status(404).json({ error: 'Produto não encontrado' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

router.delete('/products/:id', async (req, res) => {
  try {
    const id = req.params.id;
    await db.query('DELETE FROM products WHERE id=$1', [id]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

module.exports = router;
