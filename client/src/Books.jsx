import { useEffect, useState } from 'react';
import { api } from './api';

const empty = { title: '', author: '', isbn: '', total: 1 };

export default function Books() {
  const [q, setQ] = useState('');
  const [query, setQuery] = useState({ q: '', page: 1 });
  const [data, setData] = useState({ books: [], pages: 1, count: 0 });
  const [form, setForm] = useState(empty);
  const [msg, setMsg] = useState('');
  const [version, setVersion] = useState(0);

  // Debounce: search 400ms after typing stops
  useEffect(() => {
    const t = setTimeout(() => setQuery(old => old.q === q ? old : { q, page: 1 }), 400);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const ctrl = new AbortController();
    api('/books?' + new URLSearchParams(query), { signal: ctrl.signal })
      .then(setData).catch(e => e.name !== 'AbortError' && setMsg(e.message));
    return () => ctrl.abort();
  }, [query, version]);

  async function run(path, method, body, done) {
    try {
      await api(path, { method, body });
      setMsg(done);
      setVersion(v => v + 1);
      return true;
    } catch (e) { setMsg(e.message); }
  }

  async function save(e) {
    e.preventDefault();
    const ok = await run(form._id ? `/books/${form._id}` : '/books', form._id ? 'PUT' : 'POST', form, 'Book saved');
    if (ok) setForm(empty);
  }

  const issue = b => {
    const student = prompt(`Issue "${b.title}" to (student name):`);
    if (student) run(`/books/${b._id}/issue`, 'POST', { student }, 'Book issued for 14 days');
  };

  return (
    <>
      <form className="row" onSubmit={save}>
        {Object.keys(empty).map(k => (
          <input key={k} type={k === 'total' ? 'number' : 'text'} min="0" required value={form[k]}
            placeholder={k} aria-label={k} onChange={e => setForm({ ...form, [k]: e.target.value })} />
        ))}
        <button>{form._id ? 'Update book' : 'Add book'}</button>
        {form._id && <button type="button" onClick={() => setForm(empty)}>Cancel</button>}
      </form>
      <input className="search" placeholder="Search: start of title, author or ISBN" value={q} onChange={e => setQ(e.target.value)} />
      <p role="status">{msg}</p>
      <div className="scroll">
        <table>
          <thead><tr><th>Title</th><th>Author</th><th>ISBN</th><th>Available</th><th>Actions</th></tr></thead>
          <tbody>
            {data.books.map(b => (
              <tr key={b._id}>
                <td>{b.title}</td><td>{b.author}</td><td>{b.isbn}</td><td>{b.available}/{b.total}</td>
                <td>
                  <button disabled={!b.available} onClick={() => issue(b)}>Issue</button>
                  <button onClick={() => setForm(b)}>Edit</button>
                  <button onClick={() => confirm('Delete this book?') && run(`/books/${b._id}`, 'DELETE', undefined, 'Book deleted')}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!data.books.length && <p>No books found.</p>}
      <div className="row">
        <button disabled={query.page <= 1} onClick={() => setQuery({ ...query, page: query.page - 1 })}>Previous</button>
        <span>Page {query.page} of {data.pages} ({data.count} books)</span>
        <button disabled={query.page >= data.pages} onClick={() => setQuery({ ...query, page: query.page + 1 })}>Next</button>
      </div>
    </>
  );
}
