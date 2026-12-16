import { useState } from 'react';

const EMPTY = { title: '', description: '', priority: 'medium', status: 'todo', dueDate: '' };

function toFormValues(task) {
  if (!task) return EMPTY;
  return {
    title: task.title,
    description: task.description || '',
    priority: task.priority,
    status: task.status,
    dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '',
  };
}

// Mirrors the server rules so users get instant feedback;
// the server still validates everything.
function validate(values) {
  const errors = {};
  const title = values.title.trim();
  if (!title) errors.title = 'Title is required';
  else if (title.length < 3) errors.title = 'Title must be at least 3 characters';
  else if (title.length > 100) errors.title = 'Title must be at most 100 characters';
  if (values.description.length > 500) errors.description = 'Description must be at most 500 characters';
  return errors;
}

export default function TaskForm({ editingTask, onSubmit, onCancel }) {
  // The parent passes a `key` tied to the edited task, so this component
  // remounts (and re-initialises its state) whenever the target changes.
  const [values, setValues] = useState(() => toFormValues(editingTask));
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validate(values);
    if (Object.keys(clientErrors).length) {
      setErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        ...values,
        title: values.title.trim(),
        dueDate: values.dueDate || null,
      });
      if (!editingTask) setValues(EMPTY);
    } catch (err) {
      setErrors({ ...err.fieldErrors, form: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="card task-form" onSubmit={handleSubmit} noValidate>
      <h2>{editingTask ? 'Edit task' : 'New task'}</h2>

      <label>
        Title *
        <input name="title" value={values.title} onChange={handleChange} placeholder="e.g. Prepare demo" />
        {errors.title && <span className="field-error">{errors.title}</span>}
      </label>

      <label>
        Description
        <textarea name="description" rows="3" value={values.description} onChange={handleChange} />
        <span className="hint">{values.description.length}/500</span>
        {errors.description && <span className="field-error">{errors.description}</span>}
      </label>

      <div className="row">
        <label>
          Priority
          <select name="priority" value={values.priority} onChange={handleChange}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>
        <label>
          Status
          <select name="status" value={values.status} onChange={handleChange}>
            <option value="todo">To do</option>
            <option value="in-progress">In progress</option>
            <option value="done">Done</option>
          </select>
        </label>
        <label>
          Due date
          <input type="date" name="dueDate" value={values.dueDate} onChange={handleChange} />
          {errors.dueDate && <span className="field-error">{errors.dueDate}</span>}
        </label>
      </div>

      {errors.form && <p className="form-error">{errors.form}</p>}

      <div className="actions">
        <button type="submit" disabled={submitting}>
          {submitting ? 'Saving…' : editingTask ? 'Save changes' : 'Add task'}
        </button>
        {editingTask && (
          <button type="button" className="secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
