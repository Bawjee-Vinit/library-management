import { useEffect, useState } from 'react';
import { api } from './api';

export default function Issued() {
  const [list, setList] = useState([]);
  const [msg, setMsg] = useState('');
  const load = () => api('/issues').then(setList).catch(e => setMsg(e.message));
  useEffect(() => { load(); }, []);

  async function giveBack(id) {
    try {
      const { fine } = await api(`/issues/${id}/return`, { method: 'POST' });
      setMsg(`Book returned. Fine: ₹${fine}`);
      load();
    } catch (e) { setMsg(e.message); }
  }

  return (
    <>
      <p role="status">{msg}</p>
      <div className="scroll">
        <table>
          <thead><tr><th>Book</th><th>Student</th><th>Due date</th><th>Action</th></tr></thead>
          <tbody>
            {list.map(i => (
              <tr key={i._id}>
                <td>{i.book?.title}</td><td>{i.student}</td><td>{new Date(i.dueAt).toLocaleDateString('en-IN')}</td>
                <td><button onClick={() => giveBack(i._id)}>Return</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!list.length && <p>No books are issued.</p>}
    </>
  );
}
