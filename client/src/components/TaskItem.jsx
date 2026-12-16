const NEXT_STATUS = { todo: 'in-progress', 'in-progress': 'done', done: 'todo' };
const STATUS_LABEL = { todo: 'To do', 'in-progress': 'In progress', done: 'Done' };

function isOverdue(task) {
  if (!task.dueDate || task.status === 'done') return false;
  const today = new Date().toISOString().slice(0, 10);
  return task.dueDate.slice(0, 10) < today;
}

export default function TaskItem({ task, onEdit, onDelete, onStatusChange }) {
  const overdue = isOverdue(task);

  return (
    <li className={`task-item status-${task.status}`}>
      <div className="task-main">
        <div className="task-title-row">
          <h3>{task.title}</h3>
          <span className={`badge priority-${task.priority}`}>{task.priority}</span>
        </div>
        {task.description && <p className="task-desc">{task.description}</p>}
        <div className="task-meta">
          <button
            className="status-btn"
            title="Click to move to the next status"
            onClick={() => onStatusChange(task, NEXT_STATUS[task.status])}
          >
            {STATUS_LABEL[task.status]}
          </button>
          {task.dueDate && (
            <span className={overdue ? 'overdue' : ''}>
              Due {task.dueDate.slice(0, 10)}
              {overdue && ' · overdue'}
            </span>
          )}
        </div>
      </div>
      <div className="task-actions">
        <button className="secondary" onClick={() => onEdit(task)}>Edit</button>
        <button className="danger" onClick={() => onDelete(task)}>Delete</button>
      </div>
    </li>
  );
}
