export default function StatsBar({ stats }) {
  const items = [
    ['Total', stats.total],
    ['To do', stats.todo],
    ['In progress', stats['in-progress']],
    ['Done', stats.done],
  ];
  return (
    <div className="stats">
      {items.map(([label, value]) => (
        <div key={label} className="stat">
          <span className="stat-value">{value}</span>
          <span className="stat-label">{label}</span>
        </div>
      ))}
    </div>
  );
}
