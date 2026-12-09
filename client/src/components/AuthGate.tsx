import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { AuthApi, AuthMode } from '../hooks/useAuth';
import { EMAIL_RE, MIN_PASSWORD } from '../lib/auth';

interface Props {
  auth: AuthApi;
  /** Sync code of this device, offered to a new account so guest progress carries over. */
  profileId?: string;
  onClose: () => void;
}

const validate = (mode: AuthMode, email: string, password: string): string | null => {
  if (!EMAIL_RE.test(email.trim())) return 'Enter a valid email address.';
  if (!password) return 'Enter your password.';
  if (mode === 'signup' && password.length < MIN_PASSWORD) return `Password must be at least ${MIN_PASSWORD} characters.`;
  return null;
};

export const AuthGate = ({ auth, profileId, onClose }: Props) => {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const signup = mode === 'signup';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const problem = validate(mode, email, password);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    const result = await auth.submit(mode, {
      email: email.trim().toLowerCase(),
      password,
      profileId,
      ...(signup ? { name: name.trim() || undefined } : {}),
    });
    setBusy(false);
    if (result.ok) onClose();
    else setError(result.error);
  };

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    emailRef.current?.focus();
  };

  return (
    <div className="gate" role="dialog" aria-modal="true" aria-labelledby="gate-title">
      <div className="gate-card">
        <h2 id="gate-title">{signup ? 'Create your account' : 'Welcome back'}</h2>
        <p className="muted">Sign in to keep your progress on every device. You can also skip and use this device only.</p>

        <div className="auth-tabs" role="tablist" aria-label="Account">
          {(['signin', 'signup'] as const).map((m) => (
            <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => switchMode(m)}>
              {m === 'signin' ? 'Sign in' : 'Sign up'}
            </button>
          ))}
        </div>

        <form className="auth" onSubmit={onSubmit} noValidate>
          {signup && (
            <label>
              Name (optional)
              <input id="auth-name" type="text" autoComplete="nickname" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
            </label>
          )}
          <label>
            Email
            <input id="auth-email" ref={emailRef} type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label>
            Password
            <input
              id="auth-password"
              type="password"
              autoComplete={signup ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {error && (
            <p className="msg msg-err" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="pill primary" disabled={busy}>
            {busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <button type="button" className="link skip" onClick={onClose}>
          Skip for now
        </button>
      </div>
    </div>
  );
};
