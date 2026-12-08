import { useState, type FormEvent } from 'react';
import type { SyncStatus } from '../types';
import type { ProgressApi } from '../hooks/useProgress';

const STATUS_LABEL: Record<SyncStatus, string> = {
  disabled: 'Local only',
  loading: 'Loading…',
  syncing: 'Saving…',
  synced: 'Synced',
  offline: 'Offline — saved on device',
  error: 'Sync error',
};

const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};

type Props = Pick<ProgressApi, 'profileId' | 'sync' | 'switchProfile' | 'retrySync'>;

export const SyncCard = ({ profileId, sync, switchProfile, retrySync }: Props) => {
  const [copied, setCopied] = useState<'ok' | 'fail' | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  const onCopy = async () => {
    setCopied((await copyText(profileId)) ? 'ok' : 'fail');
    setTimeout(() => setCopied(null), 1800);
  };

  const onSwitch = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const result = await switchProfile(code);
    setBusy(false);
    if (result.ok) {
      setCode('');
      setMessage({ tone: 'ok', text: 'Progress loaded from that code.' });
    } else {
      setMessage({ tone: 'err', text: result.error });
    }
  };

  return (
    <div className="card">
      <div className="card-head">
        <h3>Sync</h3>
        <span className={`status status-${sync.status}`}>
          <i aria-hidden="true" />
          {STATUS_LABEL[sync.status]}
        </span>
      </div>

      {sync.enabled ? (
        <>
          <p className="muted">Enter this code on another device to share progress.</p>
          <div className="code-row">
            <code>{profileId}</code>
            <button type="button" className="pill" onClick={onCopy}>
              {copied === 'ok' ? 'Copied' : copied === 'fail' ? 'Copy failed' : 'Copy'}
            </button>
          </div>
          {(sync.status === 'error' || sync.status === 'offline') && (
            <p className="msg msg-err">
              {sync.error ?? 'Not synced.'}{' '}
              <button type="button" className="link" onClick={retrySync}>
                Retry
              </button>
            </p>
          )}
          <form className="code-form" onSubmit={onSwitch}>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="GTA6-XXXX-XXXX"
              aria-label="Sync code from another device"
              autoCapitalize="characters"
              spellCheck={false}
            />
            <button type="submit" className="pill" disabled={busy || code.trim().length < 8}>
              {busy ? 'Loading…' : 'Load'}
            </button>
          </form>
          {message && <p className={`msg msg-${message.tone}`}>{message.text}</p>}
          {sync.lastSyncedAt && (
            <p className="muted small">Last synced {new Date(sync.lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
          )}
        </>
      ) : (
        <p className="muted">Progress is saved on this device. Set VITE_API_URL to enable cross-device sync.</p>
      )}
    </div>
  );
};
