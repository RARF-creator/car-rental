const express = require('express');
const router = express.Router();
const multer = require('multer');
const { db } = require('../app');
const requireRole = require('../middleware/role');

const upload = multer({ dest: 'uploads/' });

router.post('/add-car', requireRole(['owner']), upload.single('photo'), (req, res) => {
  const { brand, model, year, price, fuel_type, transmission } = req.body;
  const owner_id = req.user.id;
  const car_photo = req.file ? req.file.filename : null;
  db.query('INSERT INTO cars (owner_id, brand, model, year, price, fuel_type, transmission, photo) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [owner_id, brand, model, year, price, fuel_type, transmission, car_photo], (err, result) => {
    if (err) return res.status(500).json({ error: err });
    res.json({ message: 'Car added! Pending admin approval.' });
  });
});
router.get('/pending-bookings', requireRole(['owner']), (req, res) => {
  db.query('SELECT * FROM bookings WHERE status="pending"', (err, results) => {
    if (err) return res.status(500).json({ error: err });
    res.json(results);
  });
});
router.post('/approve-booking/:bookingId', requireRole(['owner']), (req, res) => {
  db.query('UPDATE bookings SET status="confirmed" WHERE id=?', [req.params.bookingId], (err, result) => {
    if (err) return res.status(500).json({ error: err });
    res.json({ message: 'Booking approved.' });
  });
});
router.post('/reject-booking/:bookingId', requireRole(['owner']), (req, res) => {
  const owner_id = req.user.id;
  const bookingId = req.params.bookingId;
  db.query(
    `SELECT b.id FROM bookings b 
     JOIN cars c ON b.car_id = c.id 
     WHERE b.id = ? AND c.owner_id = ? AND b.status = 'pending'`,
    [bookingId, owner_id],
    (err, results) => {
      if (err) return res.status(500).json({ error: err });
      if (results.length === 0) return res.status(403).json({ error: "Booking not found or not your car or not pending." });
      db.query('UPDATE bookings SET status = "rejected" WHERE id = ?', [bookingId], (err2, result2) => {
        if (err2) return res.status(500).json({ error: err2 });
        res.json({ message: 'Booking rejected.' });
      });
    }
  );
});
const uploadDocs = multer({ dest: 'uploads/' });
router.post('/upload-doc', requireRole(['owner']), uploadDocs.single('doc_file'), (req, res) => {
  const { doc_type } = req.body;
  const owner_id = req.user.id;
  const doc_file = req.file ? req.file.filename : null;
  db.query('INSERT INTO documents (owner_id, doc_type, doc_file, status, user_type) VALUES (?, ?, ?, ?, ?)', [owner_id, doc_type, doc_file, 'pending', 'owner'], (err, result) => {
    if (err) return res.status(500).json({ error: err });
    res.json({ message: 'Document uploaded, pending admin verification.' });
  });
});
router.post('/approve-booking/:bookingId', requireRole(['owner']), (req, res) => {
  const owner_id = req.user.id;
  const bookingId = req.params.bookingId;

  db.query(`
    SELECT b.id, b.customer_id, d.status AS doc_status
    FROM bookings b
    JOIN cars c ON b.car_id = c.id
    LEFT JOIN documents d ON b.customer_id = d.owner_id
    WHERE b.id = ? AND c.owner_id = ? AND b.status = 'pending'
    ORDER BY d.id DESC LIMIT 1
  `, [bookingId, owner_id], (err, results) => {
    if (err) return res.status(500).json({ error: err });
    if (results.length === 0) return res.status(404).json({ error: "Booking not found or not your car." });
    const booking = results[0];
    if (!booking.doc_status || booking.doc_status !== 'approved') {
      return res.status(400).json({ error: "Customer document is not verified. You cannot approve." });
    }
    db.query('UPDATE bookings SET status = "confirmed" WHERE id = ?', [bookingId], (err2, result2) => {
      if (err2) return res.status(500).json({ error: err2 });
      res.json({ message: 'Booking approved!' });
    });
  });
});

module.exports = router;