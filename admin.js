const express = require('express');
const router = express.Router();
const { db } = require('../app');
const requireRole = require('../middleware/role');

router.post('/approve-owner/:ownerId', requireRole(['admin']), (req, res) => {
  db.query('UPDATE users SET status="approved" WHERE id=? AND user_type="owner"', [req.params.ownerId], (err, result) => {
    if (err) return res.status(500).json({ error: err });
    res.json({ message: 'Owner approved.' });
  });
});

router.post('/approve-car/:carId', requireRole(['admin']), (req, res) => {
  db.query('UPDATE cars SET approved="approved" WHERE id=?', [req.params.carId], (err, result) => {
    if (err) return res.status(500).json({ error: err });
    res.json({ message: 'Car approved.' });
  });
});
router.post('/approve-owner-doc/:docId', requireRole(['admin']), (req, res) => {
  db.query('UPDATE documents SET status = "approved" WHERE id = ? AND user_type = "owner"', [req.params.docId], (err, result) => {
    if (err) return res.status(500).json({ error: err });
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Owner document not found or already updated.' });
    res.json({ message: 'Owner document approved.' });
  });
});

router.post('/reject-owner-doc/:docId', requireRole(['admin']), (req, res) => {
  db.query('UPDATE documents SET status = "rejected" WHERE id = ? AND user_type = "owner"', [req.params.docId], (err, result) => {
    if (err) return res.status(500).json({ error: err });
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Owner document not found or already updated.' });
    res.json({ message: 'Owner document rejected.' });
  });
});
router.post('/approve-customer-doc/:docId', requireRole(['admin']), (req, res) => {
  db.query('UPDATE documents SET status = "approved" WHERE id = ? AND user_type = "customer"', [req.params.docId], (err, result) => {
    if (err) return res.status(500).json({ error: err });
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Customer document not found or already updated.' });
    res.json({ message: 'Customer document approved.' });
  });
});

router.post('/reject-customer-doc/:docId', requireRole(['admin']), (req, res) => {
  db.query('UPDATE documents SET status = "rejected" WHERE id = ? AND user_type = "customer"', [req.params.docId], (err, result) => {
    if (err) return res.status(500).json({ error: err });
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Customer document not found or already updated.' });
    res.json({ message: 'Customer document rejected.' });
  });
});
router.get('/pending-owner-docs', requireRole(['admin']), (req, res) => {
  db.query('SELECT * FROM documents WHERE status="pending" AND user_type="owner"', (err, results) => {
    if (err) return res.status(500).json({ error: err });
    res.json(results);
  });
});
router.get('/pending-customer-docs', requireRole(['admin']), (req, res) => {
  db.query('SELECT * FROM documents WHERE status="pending" AND user_type="customer"', (err, results) => {
    if (err) return res.status(500).json({ error: err });
    res.json(results);
  });
});

module.exports = router;
