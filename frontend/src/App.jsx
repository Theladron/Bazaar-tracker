import { useMemo, useState } from 'react';
import { TabNav } from './components/TabNav.jsx';
import { NewRunTab } from './tabs/NewRunTab.jsx';
import { RunsTab } from './tabs/RunsTab.jsx';
import { StatisticsTab } from './tabs/StatisticsTab.jsx';

export default function App() {
  const [tab, setTab] = useState('new');

  const content = useMemo(() => {
    if (tab === 'statistics') return <StatisticsTab />;
    if (tab === 'runs') return <RunsTab />;
    return <NewRunTab />;
  }, [tab]);

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <h1>Bazaar Run Tracker</h1>
          <p className="muted">Log heroic runs locally with Dockerized tooling.</p>
        </div>
        <TabNav activeTab={tab} onChange={setTab} />
      </header>
      <main className="content">{content}</main>
    </div>
  );
}
