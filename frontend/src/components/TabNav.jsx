const TABS = [
  { key: 'new', label: 'New Run' },
  { key: 'statistics', label: 'Statistics' },
  { key: 'runs', label: 'Runs' },
];

export function TabNav({ activeTab, onChange }) {
  return (
    <nav className="tab-nav">
      {TABS.map(({ key, label }) => (
        <button
          key={key}
          type="button"
          className={activeTab === key ? 'tab active' : 'tab'}
          onClick={() => onChange(key)}
        >
          {label}
        </button>
      ))}
    </nav>
  );
}
