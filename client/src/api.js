export async function api(path, { method = 'GET', body, signal } = {}) {
  const token = localStorage.getItem('token');
  const res = await fetch('/api' + path, {
    method, signal,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
    body: body && JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) { localStorage.removeItem('token'); location.reload(); }
  if (!res.ok) throw new Error(data.message || 'Server is not responding');
  return data;
}
