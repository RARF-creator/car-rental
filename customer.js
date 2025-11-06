const express = require('express');
const router = express.Router();
const { db } = require('../app');
const requireRole = require('../middleware/role');
router.get('/search', requireRole(['customer']), (req, res) => {
  db.query('SELECT * FROM cars WHERE status="available" AND approved="approved"', (err, results) => {
    if (err) return res.status(500).json({ error: err });
    res.json(results);
  });
});
router.post('/book/:carId', requireRole(['customer']), (req, res) => {
  const carId = req.params.carId;
  const customer_id = req.user.id;
  const { start_date, end_date } = req.body;
  db.query('SELECT * FROM bookings WHERE car_id=? AND status IN ("pending","confirmed") AND ((start_date BETWEEN ? AND ?) OR (end_date BETWEEN ? AND ?))', [carId, start_date, end_date, start_date, end_date], (err, bookings) => {
    if (err) return res.status(500).json({ error: err });
    if (bookings.length > 0) return res.status(409).json({ error: 'Car unavailable for these dates' });
    db.query('INSERT INTO bookings (car_id, customer_id, start_date, end_date, total_cost, status) VALUES (?, ?, ?, ?, ?, ?)', [carId, customer_id, start_date, end_date, 1000, 'pending'], (err, result) => {
      if (err) return res.status(500).json({ error: err });
      res.json({ message: 'Booking created!' });
    });
  });
});
router.post('/add-review', requireRole(['customer']), (req, res) => {
  const { car_id, rating, comment } = req.body;
  const customer_id = req.user.id;
  db.query('INSERT INTO reviews (customer_id, car_id, rating, comment) VALUES (?, ?, ?, ?)', [customer_id, car_id, rating, comment], (err, result) => {
    if (err) return res.status(500).json({ error: err });
    res.json({ message: 'Review added!' });
  });
});

router.get('/car-reviews/:carId', (req, res) => {
  db.query('SELECT * FROM reviews WHERE car_id=?', [req.params.carId], (err, results) => {
    if (err) return res.status(500).json({ error: err });
    res.json(results);
  });
});
router.post('/cancel-booking/:bookingId', requireRole(['customer']), (req, res) => {
  db.query('UPDATE bookings SET status="cancelled" WHERE id=?', [req.params.bookingId], (err, result) => {
    if (err) return res.status(500).json({ error: err });
    res.json({ message: 'Booking cancelled.' });
  });
});
router.post('/pay/:bookingId', requireRole(['customer']), (req, res) => {
  const { method } = req.body;
  const customer_id = req.user.id;
  db.query('SELECT total_cost FROM bookings WHERE id=?', [req.params.bookingId], (err, results) => {
    if (err || results.length===0) return res.status(500).json({ error: err || "Booking not found" });
    const amount = results[0].total_cost;
    db.query('INSERT INTO payments (booking_id, user_id, amount, method, status) VALUES (?, ?, ?, ?, ?)', [req.params.bookingId, customer_id, amount, method, 'completed'], (err, result) => {
      if (err) return res.status(500).json({ error: err });
      res.json({ message: 'Payment successful.' });
    });
  });
});
const multer = require('multer');
const uploadCustomerDocs = multer({ dest: 'uploads/customer_docs/' });

router.post('/upload-id', requireRole(['customer']), uploadCustomerDocs.single('id_document'), (req, res) => {
  const { doc_type } = req.body;
  const customer_id = req.user.id;
  const doc_file = req.file ? req.file.filename : null;
  db.query('INSERT INTO documents (owner_id, doc_type, doc_file, status, user_type) VALUES (?, ?, ?, ?, ?)', 
    [customer_id, doc_type, doc_file, 'pending', 'customer'], (err, result) => {
    if (err) return res.status(500).json({ error: err });
    res.json({ message: 'ID document uploaded for verification.' });
  });
});
router.post('/book/:carId', requireRole(['customer']), (req, res) => {
  const carId = req.params.carId;
  const customer_id = req.user.id;
  const { start_date, end_date } = req.body;


  db.query('SELECT id FROM documents WHERE owner_id = ? AND status = "approved" LIMIT 1', [customer_id], (err, docs) => {
    if (err) return res.status(500).json({ error: err });
    if (docs.length === 0) {
      return res.status(400).json({ error: "Upload your ID and get it verified before booking." });
    }
   
    db.query('SELECT * FROM bookings WHERE car_id=? AND status IN ("pending","confirmed") AND ((start_date BETWEEN ? AND ?) OR (end_date BETWEEN ? AND ?))',
      [carId, start_date, end_date, start_date, end_date], (err, bookings) => {
      if (err) return res.status(500).json({ error: err });
      if (bookings.length > 0) return res.status(409).json({ error: 'Car unavailable for these dates' });
      db.query('INSERT INTO bookings (car_id, customer_id, start_date, end_date, total_cost, status) VALUES (?, ?, ?, ?, ?, ?)',
        [carId, customer_id, start_date, end_date, 1000, 'pending'],
        (err, result) => {
          if (err) return res.status(500).json({ error: err });
          res.json({ message: 'Booking created, pending owner approval!' });
      });
    });
  });
});

module.exports = router;
