import { useEffect, useState } from 'react';
import type { AuthApi } from '../hooks/useAuth';
import type { ProgressApi } from '../hooks/useProgress';
import type { SyncStatus } from '../types';

const STATUS_LABEL: Record<SyncStatus, string> = {
  disabled: 'Local only',
  loading: 'Loading…',
  syncing: 'Saving…',
  synced: 'Saved to your account',
  offline: 'Offline — will save when back online',
  error: 'Not saved',
};

interface Props {
  auth: AuthApi;
  sync: ProgressApi['sync'];
  onRetry: () => void;
  onOpenAuth: () => void;
}

export const AccountCard = ({ auth, sync, onRetry, onOpenAuth }: Props) => {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  if (!auth.available) return null;

  const onSignOut = () => {
    if (!armed) return setArmed(true);
    setArmed(false);
    auth.signOut();
  };

  return (
    <section className="card-sec">
      <h3>Account</h3>
      {auth.user ? (
        <>
          <div className="acct">
            <span className="avatar sm" aria-hidden="true">
              {auth.user.name.slice(0, 1).toUpperCase()}
            </span>
            <div className="acct-text">
              <b>{auth.user.name}</b>
              <span>{auth.user.email}</span>
            </div>
          </div>
          <p className={`status status-${sync.status}`}>
            <i aria-hidden="true" />
            {STATUS_LABEL[sync.status]}
            {sync.status === 'error' && (
              <>
                {' · '}
                {sync.error ?? 'Unknown error'}{' '}
                <button type="button" className="link" onClick={onRetry}>
                  Retry
                </button>
              </>
            )}
          </p>
          <button type="button" className={`pill danger${armed ? ' is-armed' : ''}`} onClick={onSignOut}>
            {armed ? 'Tap again to sign out' : 'Sign out'}
          </button>
        </>
      ) : (
        <>
          <p className="muted">Guest mode: progress stays on this device. Sign in to save it to your account.</p>
          <button type="button" className="pill primary" onClick={onOpenAuth}>
            Sign in or sign up
          </button>
        </>
      )}
    </section>
  );
};
