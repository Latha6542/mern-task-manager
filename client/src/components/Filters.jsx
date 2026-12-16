export default function Filters({ filters, onChange }) {
  const update = (e) => onChange({ ...filters, [e.target.name]: e.target.value });

  return (
    <div className="filters">
      <input name="search" value={filters.search} onChange={update} placeholder="Search tasks…" />
      <select name="status" value={filters.status} onChange={update}>
        <option value="">All statuses</option>
        <option value="todo">To do</option>
        <option value="in-progress">In progress</option>
        <option value="done">Done</option>
      </select>
      <select name="priority" value={filters.priority} onChange={update}>
        <option value="">All priorities</option>
        <option value="low">Low</option>
        <option value="medium">Medium</option>
        <option value="high">High</option>
      </select>
      <select name="sort" value={filters.sort} onChange={update}>
        <option value="newest">Newest first</option>
        <option value="oldest">Oldest first</option>
        <option value="dueDate">Due date</option>
      </select>
    </div>
  );
}
