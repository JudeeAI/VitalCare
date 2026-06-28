export default function RecentList({ title, items, renderItem, emptyText = "Nothing to show yet" }) {
  return (
    <div className="bg-white dark:bg-ink-soft rounded-sm shadow-card border border-slate-200 dark:border-ink-line">
      <div className="px-4 py-3 border-b border-slate-100 dark:border-ink-line">
        <h3 className="text-sm font-semibold text-ink dark:text-white">{title}</h3>
      </div>
      <ul className="divide-y divide-slate-100 dark:divide-ink-line">
        {items?.length ? (
          items.map((item, i) => (
            <li key={item._id || i} className="px-4 py-3">
              {renderItem(item)}
            </li>
          ))
        ) : (
          <li className="px-4 py-6 text-sm text-slate-400 text-center">{emptyText}</li>
        )}
      </ul>
    </div>
  );
}
