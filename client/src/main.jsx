import { StrictMode, Suspense, lazy, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api } from './api';
import './style.css';

// Lazy loading: page code downloads only when opened
const Books = lazy(() => import('./Books'));
const Issued = lazy(() => import('./Issued'));

function App() {
  const [logged, setLogged] = useState(!!localStorage.getItem('token'));
  const [tab, setTab] = useState('books');
  const [error, setError] = useState('');

  async function login(e) {
    e.preventDefault();
    try {
      const { token } = await api('/login', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) });
      localStorage.setItem('token', token);
      setLogged(true);
    } catch (err) { setError(err.message); }
  }

  if (!logged) return (
    <form className="login" onSubmit={login}>
      <h1>Library login</h1>
      <input name="username" placeholder="Username" required />
      <input name="password" type="password" placeholder="Password" required />
      <button>Log in</button>
      <p className="error">{error}</p>
    </form>
  );

  return (
    <main>
      <nav>
        <h1>Library</h1>
        <button className={tab === 'books' ? 'on' : ''} onClick={() => setTab('books')}>Books</button>
        <button className={tab === 'issued' ? 'on' : ''} onClick={() => setTab('issued')}>Issued</button>
        <button onClick={() => { localStorage.removeItem('token'); setLogged(false); }}>Log out</button>
      </nav>
      <Suspense fallback={<p>Loading...</p>}>{tab === 'books' ? <Books /> : <Issued />}</Suspense>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
