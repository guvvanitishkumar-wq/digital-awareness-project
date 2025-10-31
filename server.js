require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const db = require('./db');

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());

const limiter = rateLimit({ windowMs: 60 * 1000, max: 60 });
app.use('/api/', limiter);

app.use('/', express.static(path.join(__dirname, 'public')));

app.get('/health', (req, res) => res.send('Digital Awareness Backend Running ✅'));

app.post('/api/feedback', (req, res) => {
  try {
    const { message } = req.body;
    if (!message || typeof message !== 'string' || message.trim() === '') {
      return res.status(400).json({ error: 'Feedback cannot be empty' });
    }

    const sanitized = message.trim().slice(0, 2000);
    const sql = 'INSERT INTO feedback (message) VALUES (?)';
    db.query(sql, [sanitized], (err, result) => {
      if (err) {
        console.error('Error saving feedback:', err);
        return res.status(500).json({ error: 'Database error' });
      }
      res.json({ success: true, id: result.insertId });
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/feedback', (req, res) => {
  db.query('SELECT id, message, submitted_at FROM feedback ORDER BY id DESC LIMIT 100', (err, results) => {
    if (err) return res.status(500).json({ error: 'Database fetch error' });
    res.json(results);
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
