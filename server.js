// server.js
const express = require('express');
const app = express();
const PORT = process.env.PORT || 8080;

// ─── Database setup (PostgreSQL) ───────────────────────
let pool;
if (process.env.DATABASE_URL) {
  const { Pool } = require('pg');
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
      rejectUnauthorized: false
    }
  });

  // Tạo bảng nếu chưa có
  (async () => {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id SERIAL PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT NOT NULL UNIQUE
        );
      `);
      console.log('✅ Database ready');
    } catch (err) {
      console.error('❌ DB init error:', err);
    }
  })();
}

app.use(express.json());
app.use(express.static('public')); // (tuỳ chọn) nếu có thư mục static

// ─── Giao diện chính: chỉ hiển thị 4 nút ───────────────
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
      <title>Backend API Tester</title>
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, sans-serif;
          display: flex;
          justify-content: center;
          align-items: center;
          min-height: 100vh;
          margin: 0;
          background: #f8fafc;
        }
        .container {
          text-align: center;
          background: white;
          padding: 2rem;
          border-radius: 16px;
          box-shadow: 0 10px 25px rgba(0,0,0,0.1);
        }
        h1 {
          color: #1e293b;
          margin-bottom: 1.5rem;
        }
        .btn {
          display: block;
          width: 200px;
          padding: 12px;
          margin: 8px auto;
          border: none;
          border-radius: 8px;
          color: white;
          font-weight: bold;
          cursor: pointer;
          transition: opacity 0.2s;
        }
        .btn:hover { opacity: 0.9; }
        .btn-get    { background: #3b82f6; } /* blue */
        .btn-post   { background: #10b981; } /* green */
        .btn-put    { background: #f59e0b; } /* amber */
        .btn-delete { background: #ef4444; } /* red */
      </style>
    </head>
    <body>
      <div class="container">
        <h1>🚀 API Tester</h1>
        <button class="btn btn-get"    onclick="callAPI('GET')">GET /users</button>
        <button class="btn btn-post"   onclick="callAPI('POST')">POST /users</button>
        <button class="btn btn-put"    onclick="callAPI('PUT')">PUT /users/1</button>
        <button class="btn btn-delete" onclick="callAPI('DELETE')">DELETE /users/1</button>
      </div>

      <script>
        async function callAPI(method) {
          const url = method === 'GET' || method === 'POST'
            ? '/api/users'
            : '/api/users/1';

          const options = { method };

          if (method === 'POST') {
            options.headers = { 'Content-Type': 'application/json' };
            options.body = JSON.stringify({
              name: 'Test User',
              email: 'test@example.com'
            });
          } else if (method === 'PUT') {
            options.headers = { 'Content-Type': 'application/json' };
            options.body = JSON.stringify({
              name: 'Updated User',
              email: 'updated@example.com'
            });
          }

          try {
            const res = await fetch(url, options);
            const data = await res.json();
            alert(\`\${method} \${res.status}: \${JSON.stringify(data, null, 2)}\`);
          } catch (err) {
            alert('Error: ' + err.message);
          }
        }
      </script>
    </body>
    </html>
  `);
});

// ─── API routes (ẩn, chỉ dùng qua JS hoặc API client) ──
if (pool) {
  // GET all
  app.get('/api/users', async (req, res) => {
    try {
      const r = await pool.query('SELECT * FROM users');
      res.json(r.rows);
    } catch (e) {
      res.status(500).json({ error: 'DB error' });
    }
  });

  // GET one
  app.get('/api/users/:id', async (req, res) => {
    try {
      const r = await pool.query('SELECT * FROM users WHERE id = $1', [req.params.id]);
      r.rows.length ? res.json(r.rows[0]) : res.status(404).json({ error: 'Not found' });
    } catch (e) {
      res.status(500).json({ error: 'DB error' });
    }
  });

  // POST
  app.post('/api/users', async (req, res) => {
    try {
      const { name, email } = req.body;
      if (!name || !email) return res.status(400).json({ error: 'Name & email required' });
      const r = await pool.query(
        'INSERT INTO users (name, email) VALUES ($1, $2) RETURNING *',
        [name, email]
      );
      res.status(201).json(r.rows[0]);
    } catch (e) {
      if (e.code === '23505') return res.status(400).json({ error: 'Email exists' });
      res.status(500).json({ error: 'DB error' });
    }
  });

  // PUT
  app.put('/api/users/:id', async (req, res) => {
    try {
      const { name, email } = req.body;
      if (!name || !email) return res.status(400).json({ error: 'Name & email required' });
      const r = await pool.query(
        'UPDATE users SET name = $1, email = $2 WHERE id = $3 RETURNING *',
        [name, email, req.params.id]
      );
      r.rows.length ? res.json(r.rows[0]) : res.status(404).json({ error: 'Not found' });
    } catch (e) {
      if (e.code === '23505') return res.status(400).json({ error: 'Email exists' });
      res.status(500).json({ error: 'DB error' });
    }
  });

  // DELETE
  app.delete('/api/users/:id', async (req, res) => {
    try {
      const r = await pool.query('DELETE FROM users WHERE id = $1 RETURNING *', [req.params.id]);
      r.rows.length
        ? res.json({ message: 'Deleted', user: r.rows[0] })
        : res.status(404).json({ error: 'Not found' });
    } catch (e) {
      res.status(500).json({ error: 'DB error' });
    }
  });
} else {
  // Fallback: dùng mảng nếu chưa có DB (cho dev local)
  let users = [{ id: 1, name: 'Alice', email: 'alice@example.com' }];
  let nextId = 2;

  app.get('/api/users', (req, res) => res.json(users));
  app.get('/api/users/:id', (req, res) => {
    const u = users.find(x => x.id == req.params.id);
    u ? res.json(u) : res.status(404).json({ error: 'Not found' });
  });
  app.post('/api/users', (req, res) => {
    const { name, email } = req.body;
    if (!name || !email) return res.status(400).json({ error: 'Name & email required' });
    const u = { id: nextId++, name, email };
    users.push(u);
    res.status(201).json(u);
  });
  app.put('/api/users/:id', (req, res) => {
    const i = users.findIndex(x => x.id == req.params.id);
    if (i === -1) return res.status(404).json({ error: 'Not found' });
    const { name, email } = req.body;
    if (!name || !email) return res.status(400).json({ error: 'Name & email required' });
    users[i] = { id: +req.params.id, name, email };
    res.json(users[i]);
  });
  app.delete('/api/users/:id', (req, res) => {
    const i = users.findIndex(x => x.id == req.params.id);
    if (i === -1) return res.status(404).json({ error: 'Not found' });
    res.json({ message: 'Deleted', user: users.splice(i, 1)[0] });
  });
}

// ─── Khởi động server ───────────────────────────────────
app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
});