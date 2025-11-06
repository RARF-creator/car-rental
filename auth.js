const express = require('express');
const router = express.Router();
const { db } = require('../app');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

router.post('/register', async (req, res) => {
  const { username, email, password, user_type } = req.body;
  if (!username || !email || !password || !user_type) return res.status(400).json({ error: 'Required fields missing' });
  const hashedPassword = await bcrypt.hash(password, 10);
  db.query('INSERT INTO users (username, email, password, user_type) VALUES (?, ?, ?, ?)', [username, email, hashedPassword, user_type], (err, result) => {
    if (err) return res.status(500).json({ error: err });
    res.json({ message: "Registration successful! Owners require approval." });
  });
});

router.post('/login', (req, res) => {
  const { username, password } = req.body;
  db.query('SELECT * FROM users WHERE username = ?', [username], async (err, results) => {
    if (err) return res.status(500).json({ error: err });
    if (results.length === 0) return res.status(401).json({ error: 'Invalid credentials' });
    const user = results[0];
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });
    if (user.user_type === 'owner' && user.status !== 'approved') return res.status(403).json({ error: 'Owner not approved yet' });
    const token = jwt.sign({ id: user.id, role: user.user_type }, 'SECRET_KEY', { expiresIn: '1h' });
    res.json({ token, user_type: user.user_type });
  });
});

module.exports = router;
