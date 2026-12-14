import mongoose from 'mongoose';
const { Schema, model } = mongoose;

const book = new Schema({
  title: { type: String, required: true, trim: true },
  author: { type: String, required: true, trim: true },
  isbn: { type: String, required: true, unique: true, trim: true },
  total: { type: Number, required: true, min: 0 },
  available: { type: Number, min: 0 },
  titleLower: String,
  authorLower: String
});
// Indexes: fast search and sorting
book.index({ titleLower: 1 });
book.index({ authorLower: 1 });
book.pre('validate', function () {
  this.titleLower = this.title?.toLowerCase();
  this.authorLower = this.author?.toLowerCase();
  this.available ??= this.total;
});

const issue = new Schema({
  book: { type: Schema.Types.ObjectId, ref: 'Book', required: true },
  student: { type: String, required: true, trim: true },
  issuedAt: { type: Date, default: Date.now },
  dueAt: Date,
  returnedAt: { type: Date, default: null },
  fine: { type: Number, default: 0 }
});
issue.index({ returnedAt: 1, dueAt: 1 });

export const Book = model('Book', book);
export const Issue = model('Issue', issue);
