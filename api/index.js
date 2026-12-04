const express = require('express');
const cors = require('cors');
const { getPool } = require('./db');
const { fallbackProducts } = require('./seedData');

const app = express();
app.use(cors());
app.use(express.json());

// In-memory store when MySQL env vars are not configured (keeps Vercel serverless demo 100% functional)
let memoryCart = [];
let memoryOrders = [];

// Health & DB Status Route
app.get('/api/health', async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.json({ status: 'ok', database: 'in-memory-fallback', message: 'Configure DB_HOST, DB_USER, DB_NAME in .env for live MySQL' });
  }
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'mysql-connected' });
  } catch (err) {
    res.json({ status: 'ok', database: 'in-memory-fallback', error: err.message });
  }
});

// GET /api/products — Dynamic Inventory & Filtering
app.get('/api/products', async (req, res) => {
  const { category, sub_category, search, maxRent, sort } = req.query;
  const pool = getPool();

  try {
    let items = [];
    if (pool) {
      const [rows] = await pool.query('SELECT * FROM products');
      items = rows.map((row) => ({
        ...row,
        tenure_options: typeof row.tenure_options === 'string' ? JSON.parse(row.tenure_options) : row.tenure_options,
        specs: typeof row.specs === 'string' ? JSON.parse(row.specs) : row.specs,
        in_stock: Boolean(row.in_stock)
      }));
    } else {
      items = [...fallbackProducts];
    }

    if (category && category !== 'All') {
      items = items.filter((p) => p.category.toLowerCase() === category.toLowerCase());
    }
    if (sub_category && sub_category !== 'All') {
      items = items.filter((p) => p.sub_category.toLowerCase() === sub_category.toLowerCase());
    }
    if (maxRent) {
      items = items.filter((p) => p.monthly_rent <= Number(maxRent));
    }
    if (search) {
      const q = search.toLowerCase();
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sub_category.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }
    if (sort === 'price_asc') items.sort((a, b) => a.monthly_rent - b.monthly_rent);
    if (sort === 'price_desc') items.sort((a, b) => b.monthly_rent - a.monthly_rent);
    if (sort === 'rating') items.sort((a, b) => b.rating - a.rating);

    res.json({ count: items.length, products: items });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch inventory', details: error.message });
  }
});

// GET /api/cart — Fetch Cart Workflow
app.get('/api/cart', async (req, res) => {
  const sessionId = req.query.sessionId || 'guest-session';
  const pool = getPool();

  try {
    if (pool) {
      const [rows] = await pool.query(
        `SELECT c.id, c.product_id, c.tenure_months, c.quantity,
                p.name, p.category, p.monthly_rent, p.deposit, p.image_url
         FROM cart_items c
         JOIN products p ON c.product_id = p.id
         WHERE c.session_id = ?`,
        [sessionId]
      );
      return res.json({ items: rows });
    }

    const sessionItems = memoryCart.filter((item) => item.session_id === sessionId);
    res.json({ items: sessionItems });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load cart', details: error.message });
  }
});

// POST /api/cart — Add or Update Rental Item in Cart
app.post('/api/cart', async (req, res) => {
  const { sessionId = 'guest-session', productId, tenureMonths = 6, quantity = 1 } = req.body;
  const pool = getPool();

  try {
    if (pool) {
      const [existing] = await pool.query(
        'SELECT * FROM cart_items WHERE session_id = ? AND product_id = ? AND tenure_months = ?',
        [sessionId, productId, tenureMonths]
      );
      if (existing.length > 0) {
        await pool.query('UPDATE cart_items SET quantity = quantity + ? WHERE id = ?', [
          quantity,
          existing[0].id
        ]);
      } else {
        await pool.query(
          'INSERT INTO cart_items (session_id, product_id, tenure_months, quantity) VALUES (?, ?, ?, ?)',
          [sessionId, productId, tenureMonths, quantity]
        );
      }
      const [rows] = await pool.query(
        `SELECT c.id, c.product_id, c.tenure_months, c.quantity,
                p.name, p.category, p.monthly_rent, p.deposit, p.image_url
         FROM cart_items c
         JOIN products p ON c.product_id = p.id
         WHERE c.session_id = ?`,
        [sessionId]
      );
      return res.json({ message: 'Cart updated', items: rows });
    }

    const product = fallbackProducts.find((p) => p.id === Number(productId));
    if (!product) return res.status(404).json({ error: 'Product not found' });

    const existingIdx = memoryCart.findIndex(
      (i) => i.session_id === sessionId && i.product_id === product.id && i.tenure_months === Number(tenureMonths)
    );

    if (existingIdx > -1) {
      memoryCart[existingIdx].quantity += Number(quantity);
    } else {
      memoryCart.push({
        id: Date.now() + Math.floor(Math.random() * 1000),
        session_id: sessionId,
        product_id: product.id,
        tenure_months: Number(tenureMonths),
        quantity: Number(quantity),
        name: product.name,
        category: product.category,
        monthly_rent: product.monthly_rent,
        deposit: product.deposit,
        image_url: product.image_url
      });
    }

    res.json({
      message: 'Cart updated',
      items: memoryCart.filter((item) => item.session_id === sessionId)
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update cart', details: error.message });
  }
});

// PATCH /api/cart/:id — Update Tenure or Quantity
app.patch('/api/cart/:id', async (req, res) => {
  const { id } = req.params;
  const { quantity, tenureMonths, sessionId = 'guest-session' } = req.body;
  const pool = getPool();

  try {
    if (pool) {
      if (quantity !== undefined && quantity <= 0) {
        await pool.query('DELETE FROM cart_items WHERE id = ?', [id]);
      } else {
        if (quantity !== undefined) {
          await pool.query('UPDATE cart_items SET quantity = ? WHERE id = ?', [quantity, id]);
        }
        if (tenureMonths !== undefined) {
          await pool.query('UPDATE cart_items SET tenure_months = ? WHERE id = ?', [tenureMonths, id]);
        }
      }
      const [rows] = await pool.query(
        `SELECT c.id, c.product_id, c.tenure_months, c.quantity,
                p.name, p.category, p.monthly_rent, p.deposit, p.image_url
         FROM cart_items c
         JOIN products p ON c.product_id = p.id
         WHERE c.session_id = ?`,
        [sessionId]
      );
      return res.json({ items: rows });
    }

    const idx = memoryCart.findIndex((i) => String(i.id) === String(id));
    if (idx > -1) {
      if (quantity !== undefined && quantity <= 0) {
        memoryCart.splice(idx, 1);
      } else {
        if (quantity !== undefined) memoryCart[idx].quantity = Number(quantity);
        if (tenureMonths !== undefined) memoryCart[idx].tenure_months = Number(tenureMonths);
      }
    }
    res.json({ items: memoryCart.filter((item) => item.session_id === sessionId) });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update cart item', details: error.message });
  }
});

// DELETE /api/cart/:id — Remove Item from Cart
app.delete('/api/cart/:id', async (req, res) => {
  const { id } = req.params;
  const sessionId = req.query.sessionId || 'guest-session';
  const pool = getPool();

  try {
    if (pool) {
      await pool.query('DELETE FROM cart_items WHERE id = ?', [id]);
      const [rows] = await pool.query(
        `SELECT c.id, c.product_id, c.tenure_months, c.quantity,
                p.name, p.category, p.monthly_rent, p.deposit, p.image_url
         FROM cart_items c
         JOIN products p ON c.product_id = p.id
         WHERE c.session_id = ?`,
        [sessionId]
      );
      return res.json({ items: rows });
    }

    memoryCart = memoryCart.filter((item) => String(item.id) !== String(id));
    res.json({ items: memoryCart.filter((item) => item.session_id === sessionId) });
  } catch (error) {
    res.status(500).json({ error: 'Failed to remove item', details: error.message });
  }
});

// POST /api/orders — Complete Rental Checkout Workflow
app.post('/api/orders', async (req, res) => {
  const {
    sessionId = 'guest-session',
    customerName,
    customerEmail,
    customerPhone,
    deliveryAddress,
    city,
    totalMonthlyRent,
    totalDeposit,
    items = []
  } = req.body;

  if (!customerName || !customerPhone || !deliveryAddress) {
    return res.status(400).json({ error: 'Name, phone, and delivery address are required.' });
  }

  const orderCode = 'RE-' + Math.floor(100000 + Math.random() * 900000);
  const pool = getPool();

  try {
    if (pool) {
      await pool.query(
        `INSERT INTO rental_orders
         (order_code, customer_name, customer_email, customer_phone, delivery_address, city, total_monthly_rent, total_deposit)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [orderCode, customerName, customerEmail || '', customerPhone, deliveryAddress, city || 'Pune', totalMonthlyRent, totalDeposit]
      );
      await pool.query('DELETE FROM cart_items WHERE session_id = ?', [sessionId]);
    } else {
      memoryOrders.push({
        orderCode,
        customerName,
        customerEmail,
        customerPhone,
        deliveryAddress,
        city: city || 'Pune',
        totalMonthlyRent,
        totalDeposit,
        items,
        createdAt: new Date().toISOString()
      });
      memoryCart = memoryCart.filter((item) => item.session_id !== sessionId);
    }

    res.status(201).json({
      message: 'Rental subscription confirmed!',
      order: {
        orderCode,
        customerName,
        city: city || 'Pune',
        totalMonthlyRent,
        totalDeposit,
        estimatedDelivery: 'Within 48 Hours'
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Checkout failed', details: error.message });
  }
});

// Local server startup (Vercel imports `app` directly)
if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`RentEase Express API running at http://localhost:${PORT}`);
  });
}

module.exports = app;
