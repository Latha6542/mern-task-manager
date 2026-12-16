const BASE_URL = import.meta.env.VITE_API_URL || '/api';

// Wraps fetch: parses JSON and turns non-2xx responses into Errors
// that carry the server's message and per-field validation errors.
async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    throw new Error('Cannot reach the server. Is the API running?');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.message || `Request failed (${res.status})`);
    error.fieldErrors = data.errors || {};
    throw error;
  }
  return data;
}

export function fetchTasks(filters = {}) {
  const params = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value !== '' && value != null)
  );
  const query = params.toString();
  return request(`/tasks${query ? `?${query}` : ''}`);
}

export const fetchStats = () => request('/tasks/stats');

export const createTask = (task) =>
  request('/tasks', { method: 'POST', body: JSON.stringify(task) });

export const updateTask = (id, updates) =>
  request(`/tasks/${id}`, { method: 'PUT', body: JSON.stringify(updates) });

export const deleteTask = (id) => request(`/tasks/${id}`, { method: 'DELETE' });
