import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import compression from 'compression';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { Book, Issue } from './models.js';

const { MONGO_URI, JWT_SECRET, ADMIN_USER, ADMIN_PASS, PORT = 5000 } = process.env;
if (!MONGO_URI || !JWT_SECRET) throw new Error('server/.env file banao (.env.example dekho)');

const app = express();
app.use(cors(), compression(), express.json());

const wrap = fn => (req, res, next) => fn(req, res).catch(next);
const fail = (res, message, code = 400) => res.status(code).json({ message });

// In-memory cache (30 sec), cleared on every change
const cache = new Map();
const TTL = 30000;

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  if (username !== ADMIN_USER || password !== ADMIN_PASS) return fail(res, 'Wrong username or password', 401);
  res.json({ token: jwt.sign({ username }, JWT_SECRET, { expiresIn: '8h' }) });
});

app.use('/api', (req, res, next) => {
  try {
    jwt.verify(req.headers.authorization?.split(' ')[1], JWT_SECRET);
    next();
  } catch {
    fail(res, 'Please log in again', 401);
  }
});

app.get('/api/books', wrap(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = 15;
  const q = String(req.query.q || '').trim();
  const key = JSON.stringify([q.toLowerCase(), page]);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.time < TTL) return res.set('X-Cache', 'HIT').json(hit.data);

  // Anchored prefix regex can use the index
  const safe = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const prefix = new RegExp('^' + safe.toLowerCase());
  const filter = q ? { $or: [{ titleLower: prefix }, { authorLower: prefix }, { isbn: new RegExp('^' + safe) }] } : {};

  const [books, count] = await Promise.all([
    Book.find(filter).sort({ titleLower: 1 }).skip((page - 1) * limit).limit(limit)
      .select('title author isbn total available').lean(),
    q ? Book.countDocuments(filter) : Book.estimatedDocumentCount()
  ]);
  const data = { books, count, page, pages: Math.max(1, Math.ceil(count / limit)) };
  if (cache.size > 200) cache.clear();
  cache.set(key, { time: Date.now(), data });
  res.set('X-Cache', 'MISS').json(data);
}));

app.post('/api/books', wrap(async (req, res) => {
  const { title, author, isbn, total } = req.body;
  await Book.create({ title, author, isbn, total });
  cache.clear();
  res.status(201).json({ ok: true });
}));

app.put('/api/books/:id', wrap(async (req, res) => {
  const book = await Book.findById(req.params.id);
  if (!book) return fail(res, 'Book not found', 404);
  const { title, author, isbn, total } = req.body;
  const available = book.available + (Number(total) - book.total);
  if (available < 0) return fail(res, 'Copies cannot be less than issued copies');
  book.set({ title, author, isbn, total, available });
  await book.save();
  cache.clear();
  res.json({ ok: true });
}));

app.delete('/api/books/:id', wrap(async (req, res) => {
  if (await Issue.exists({ book: req.params.id, returnedAt: null })) return fail(res, 'Book is issued, return it first');
  await Book.findByIdAndDelete(req.params.id);
  cache.clear();
  res.json({ ok: true });
}));

app.post('/api/books/:id/issue', wrap(async (req, res) => {
  const student = String(req.body.student || '').trim();
  if (!student) return fail(res, 'Student name is required');
  const book = await Book.findOneAndUpdate({ _id: req.params.id, available: { $gt: 0 } }, { $inc: { available: -1 } });
  if (!book) return fail(res, 'No copy available');
  await Issue.create({ book: book._id, student, dueAt: new Date(Date.now() + 14 * 864e5) });
  cache.clear();
  res.json({ ok: true });
}));

app.get('/api/issues', wrap(async (req, res) => {
  res.json(await Issue.find({ returnedAt: null }).sort({ dueAt: 1 }).limit(100).populate('book', 'title').lean());
}));

app.post('/api/issues/:id/return', wrap(async (req, res) => {
  const issue = await Issue.findOneAndUpdate({ _id: req.params.id, returnedAt: null }, { returnedAt: new Date() }, { new: true });
  if (!issue) return fail(res, 'Already returned');
  issue.fine = Math.max(0, Math.ceil((issue.returnedAt - issue.dueAt) / 864e5)) * 5; // Rs 5 per late day
  await issue.save();
  await Book.updateOne({ _id: issue.book }, { $inc: { available: 1 } });
  cache.clear();
  res.json({ fine: issue.fine });
}));

app.use((err, req, res, next) => {
  console.error(err);
  fail(res, err.code === 11000 ? 'ISBN already exists' : err.message);
});

await mongoose.connect(MONGO_URI);
app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
