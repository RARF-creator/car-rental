const express = require('express');
const cors = require('cors');
const mysql = require('mysql2');
const app = express();

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'car_rental'
});

db.connect((err) => {
  if (err) throw err;
  console.log("MySQL Connected!");
});

module.exports = { app, db };

const authRoutes = require('./routes/auth');
const ownerRoutes = require('./routes/owner');
const customerRoutes = require('./routes/customer');
const adminRoutes = require('./routes/admin');

app.use('/api/auth', authRoutes);
app.use('/api/owner', ownerRoutes);
app.use('/api/customer', customerRoutes);
app.use('/api/admin', adminRoutes);

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});
