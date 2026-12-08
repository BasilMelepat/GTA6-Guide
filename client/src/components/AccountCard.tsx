import { useEffect, useState } from 'react';
import type { AuthApi } from '../hooks/useAuth';

export const AccountCard = ({ auth, onOpenAuth }: { auth: AuthApi; onOpenAuth: () => void }) => {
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
    <div className="card">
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
          <button type="button" className={`pill danger${armed ? ' is-armed' : ''}`} onClick={onSignOut}>
            {armed ? 'Tap again to sign out' : 'Sign out'}
          </button>
        </>
      ) : (
        <>
          <p className="muted">Guest mode: progress stays on this device unless you share the sync code.</p>
          <button type="button" className="pill primary" onClick={onOpenAuth}>
            Sign in or sign up
          </button>
        </>
      )}
    </div>
  );
};
