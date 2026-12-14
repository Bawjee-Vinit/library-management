import 'dotenv/config';
import mongoose from 'mongoose';
import { Book, Issue } from './models.js';

const words = ['Data', 'Java', 'Python', 'Network', 'Cloud', 'Web', 'Database', 'System', 'Design', 'Algorithm'];
const authors = ['Sharma', 'Patel', 'Mehta', 'Iyer', 'Khan', 'Gupta', 'Shah', 'Verma'];

await mongoose.connect(process.env.MONGO_URI);
await Promise.all([Book.deleteMany(), Issue.deleteMany()]);
await Book.init();
const books = Array.from({ length: 10000 }, (_, i) => {
  const title = `${words[i % 10]} ${words[(i * 7 + 3) % 10]} Vol ${i + 1}`;
  const author = `${authors[i % 8]} ${String.fromCharCode(65 + (i % 26))}`;
  return { title, author, isbn: String(9780000000000 + i), total: 3, available: 3,
    titleLower: title.toLowerCase(), authorLower: author.toLowerCase() };
});
await Book.insertMany(books);
console.log('10000 books added');
await mongoose.disconnect();
