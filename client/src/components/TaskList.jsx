import TaskItem from './TaskItem';

export default function TaskList({ tasks, loading, ...handlers }) {
  if (loading) return <p className="empty">Loading tasks…</p>;
  if (tasks.length === 0) return <p className="empty">No tasks found. Add one above!</p>;

  return (
    <ul className="task-list">
      {tasks.map((task) => (
        <TaskItem key={task._id} task={task} {...handlers} />
      ))}
    </ul>
  );
}
