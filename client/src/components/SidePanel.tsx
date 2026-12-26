import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import type { Chapter, ViewId } from '../types';
import type { ProgressApi } from '../hooks/useProgress';
import { views, chapterItems, mainMissionIds } from '../data/gta6';
import { tally, weightedPercent } from '../lib/selectors';
import { fmtPct } from '../lib/format';
import { ProgressBar } from './ProgressBar';
import { AccountCard } from './AccountCard';
import type { AuthApi } from '../hooks/useAuth';

const viewItems = (id: ViewId) => views.find((v) => v.id === id)?.chapters.flatMap(chapterItems) ?? [];
const completeChapters = views.find((v) => v.id === 'complete')!.chapters;
const completionChapter = completeChapters[0] as Chapter;
const trophyChapter = completeChapters.find((c) => c.id === 'tr-trophies') as Chapter;
const completionItems = chapterItems(completionChapter);
const trophyItems = chapterItems(trophyChapter);

const downloadJson = (filename: string, data: unknown) => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

interface Props {
  progress: ProgressApi;
  auth: AuthApi;
  onOpenAuth: () => void;
}

const GUIDES = [
  {
    href: 'https://rdr2-fullguide.vercel.app/',
    title: 'Try the RDR2 guide',
    note: 'Red Dead Redemption 2 completion tracker',
    icon: <img src="/icons/rdr2.png" alt="" width="44" height="44" draggable={false} />,
  },
  {
    href: 'https://bond-fullguide.vercel.app/',
    title: 'Try the Bond guide',
    note: 'Bond Ledger completion tracker',
    icon: <img src="/icons/bond.svg" alt="" width="44" height="44" draggable={false} />,
  },
];

export const SidePanel = ({ progress, auth, onOpenAuth }: Props) => {
  const { state } = progress;
  const [armed, setArmed] = useState(false);
  const [backupMsg, setBackupMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  const mainDone = mainMissionIds.filter((id) => state.checked[id]).length;
  const stats = [
    { label: 'Main missions', value: `${mainDone}/${mainMissionIds.length}`, pct: (mainDone / mainMissionIds.length) * 100 },
    ...(['side', 'collect'] as const).map((id) => {
      const t = tally(viewItems(id), state);
      return { label: views.find((v) => v.id === id)!.label, value: `${t.done}/${t.total}`, pct: t.pct };
    }),
    (() => {
      const t = tally(trophyItems, state);
      return { label: 'Trophies', value: `${t.done}/${t.total}`, pct: t.pct };
    })(),
  ];
  const hundred = weightedPercent(completionItems, state);

  const onImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const result = progress.importBackup(JSON.parse(await file.text()));
      setBackupMsg(result.ok ? { tone: 'ok', text: 'Backup restored.' } : { tone: 'err', text: result.error });
    } catch {
      setBackupMsg({ tone: 'err', text: 'Could not read that file.' });
    }
  };

  const onReset = () => {
    if (!armed) return setArmed(true);
    progress.reset();
    setArmed(false);
  };

  return (
    <div className="panel">
      <div className="card hero">
        <span className="eyebrow">In-game 100% estimate</span>
        <strong className="big">{fmtPct(hundred)}</strong>
        <ProgressBar pct={hundred} label="100% completion estimate" />
      </div>

      <div className="card">
        <h3>Progress</h3>
        <ul className="stats">
          {stats.map((s) => (
            <li key={s.label}>
              <span>{s.label}</span>
              <b>{s.value}</b>
              <ProgressBar pct={s.pct} size="sm" label={s.label} />
            </li>
          ))}
        </ul>
      </div>

      <div className="card">
        <AccountCard auth={auth} sync={progress.sync} onRetry={progress.retrySync} onOpenAuth={onOpenAuth} />

        <section className="card-sec">
          <h3>Backup</h3>
          <div className="btn-row">
            <button type="button" className="pill" onClick={() => downloadJson(`leonida-ledger-${new Date().toISOString().slice(0, 10)}.json`, state)}>
              Export
            </button>
            <button type="button" className="pill" onClick={() => fileRef.current?.click()}>
              Import
            </button>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onImport} />
          </div>
          {backupMsg && <p className={`msg msg-${backupMsg.tone}`}>{backupMsg.text}</p>}
          <button type="button" className={`pill danger${armed ? ' is-armed' : ''}`} onClick={onReset}>
            {armed ? 'Tap again to erase everything' : 'Reset all progress'}
          </button>
        </section>
      </div>

      <div className="guides">
        <p className="guides-label">More guides</p>
        {GUIDES.map((g) => (
          <a key={g.href} className="sibling" href={g.href} target="_blank" rel="noopener noreferrer">
            {g.icon}
            <span>
              <b>{g.title}</b>
              <small>{g.note}</small>
            </span>
            <svg className="ext" viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
              <path d="M5 5v14h14v-7h-2v5H7V7h5V5H5zm9 0v2h1.59l-6.3 6.29 1.42 1.42L17 8.41V10h2V5h-5z" />
            </svg>
          </a>
        ))}
        <p className="guides-note">Use the same login (email and password) on every guide. One account covers them all.</p>
      </div>

      <p className="imgcredit">
        Fan-made, not affiliated with Rockstar Games. Character portraits from{' '}
        <a href="https://www.gtabase.com/gta-6/characters/" target="_blank" rel="noopener noreferrer">
          GTABase
        </a>
        .
      </p>
      <p className="version">v{__APP_VERSION__.replace('+', ' · build ')}</p>
    </div>
  );
};
