const DESTINATIONS = [
  ["today", "Today", "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z"],
  ["rhythm", "Rhythm", "M2 7c4-5 6 5 10 0s6 5 10 0M2 12c4-5 6 5 10 0s6 5 10 0M2 17c4-5 6 5 10 0s6 5 10 0"],
  ["journal", "Journal", "M12 6C8 3 5 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-3-1-6-1-10 2Zm0 0v15"],
  ["history", "History", "M3 6h18v15H3zM3 10h18M7 3v5m10-5v5m-9 6h1m6 0h1m-8 3h1m6 0h1"],
];

export function JournalIcon({ path }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

export default function JournalNavigation({ view, onNavigate }) {
  return (
    <nav className="journal-navigation" aria-label="Main navigation">
      {DESTINATIONS.map(([key, label, path]) => (
        <button key={key} type="button" aria-current={view === key ? "page" : undefined} onClick={() => onNavigate(key)}>
          <JournalIcon path={path} />
          {label}
        </button>
      ))}
    </nav>
  );
}
