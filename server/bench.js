// Compares the same search with and without an index
import 'dotenv/config';
import mongoose from 'mongoose';
import { Book } from './models.js';

await mongoose.connect(process.env.MONGO_URI);
for (const [name, hint] of [['Without index', { $natural: 1 }], ['With index', { titleLower: 1 }]]) {
  const r = await Book.find({ titleLower: /^python web/ }).hint(hint).explain('executionStats');
  const s = r.executionStats;
  console.log(`${name}: ${s.totalDocsExamined} docs examined, ${s.executionTimeMillis} ms`);
}
await mongoose.disconnect();
