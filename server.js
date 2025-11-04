// server.js
const express = require('express');
const app = express();
const PORT = process.env.PORT || 8080;

// Middleware để parse JSON body
app.use(express.json());

// Dữ liệu mẫu (lưu trong RAM)
let users = [
  { id: 1, name: 'Alice', email: 'alice@example.com' },
  { id: 2, name: 'Bob', email: 'bob@example.com' }
];

let nextId = 3;

// ─── GET: Lấy tất cả người dùng ───────────────────────
app.get('/users', (req, res) => {
  res.json(users);
});

// ─── GET: Lấy 1 người dùng theo ID ─────────────────────
app.get('/users/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const user = users.find(u => u.id === id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  res.json(user);
});

// ─── POST: Tạo người dùng mới ─────────────────────────
app.post('/users', (req, res) => {
  const { name, email } = req.body;
  if (!name || !email) {
    return res.status(400).json({ error: 'Name and email are required' });
  }
  const newUser = { id: nextId++, name, email };
  users.push(newUser);
  res.status(201).json(newUser);
});

// ─── PUT: Cập nhật người dùng ─────────────────────────
app.put('/users/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const userIndex = users.findIndex(u => u.id === id);
  if (userIndex === -1) {
    return res.status(404).json({ error: 'User not found' });
  }
  const { name, email } = req.body;
  if (!name || !email) {
    return res.status(400).json({ error: 'Name and email are required' });
  }
  users[userIndex] = { id, name, email };
  res.json(users[userIndex]);
});

// ─── DELETE: Xóa người dùng ───────────────────────────
app.delete('/users/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const userIndex = users.findIndex(u => u.id === id);
  if (userIndex === -1) {
    return res.status(404).json({ error: 'User not found' });
  }
  const deletedUser = users.splice(userIndex, 1)[0];
  res.json({ message: 'User deleted', user: deletedUser });
});

// ─── Health check ─────────────────────────────────────
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', users: users.length });
});

// ─── Khởi động server ─────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});