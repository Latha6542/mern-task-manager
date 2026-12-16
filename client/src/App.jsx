import { useCallback, useEffect, useState } from 'react';
import * as api from './api/tasks';
import TaskForm from './components/TaskForm';
import Filters from './components/Filters';
import StatsBar from './components/StatsBar';
import TaskList from './components/TaskList';

const INITIAL_FILTERS = { search: '', status: '', priority: '', sort: 'newest' };
const EMPTY_STATS = { total: 0, todo: 0, 'in-progress': 0, done: 0 };

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [editingTask, setEditingTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [taskList, statCounts] = await Promise.all([api.fetchTasks(filters), api.fetchStats()]);
      setTasks(taskList);
      setStats(statCounts);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Debounce so typing in the search box doesn't fire a request per keystroke
  useEffect(() => {
    const timer = setTimeout(loadData, 250);
    return () => clearTimeout(timer);
  }, [loadData]);

  const handleSubmit = async (values) => {
    if (editingTask) {
      await api.updateTask(editingTask._id, values);
      setEditingTask(null);
    } else {
      await api.createTask(values);
    }
    await loadData();
  };

  const handleDelete = async (task) => {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    try {
      await api.deleteTask(task._id);
      if (editingTask?._id === task._id) setEditingTask(null);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleStatusChange = async (task, status) => {
    try {
      await api.updateTask(task._id, { status });
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container">
      <header>
        <h1>TaskFlow</h1>
        <p>A simple task manager built with the MERN stack.</p>
      </header>

      <StatsBar stats={stats} />

      {error && (
        <div className="banner-error" role="alert">
          {error}
          <button className="link" onClick={() => setError('')}>Dismiss</button>
        </div>
      )}

      <TaskForm
        key={editingTask?._id ?? 'new'}
        editingTask={editingTask} onSubmit={handleSubmit} onCancel={() => setEditingTask(null)} />

      <section className="card">
        <Filters filters={filters} onChange={setFilters} />
        <TaskList
          tasks={tasks}
          loading={loading}
          onEdit={(task) => {
            setEditingTask(task);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onDelete={handleDelete}
          onStatusChange={handleStatusChange}
        />
      </section>
    </div>
  );
}
