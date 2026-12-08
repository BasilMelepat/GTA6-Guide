interface Props {
  pct: number;
  label?: string;
  size?: 'sm' | 'md';
}

export const ProgressBar = ({ pct, label, size = 'md' }: Props) => (
  <div
    className={`bar bar-${size}`}
    role="progressbar"
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={Math.round(pct)}
    aria-label={label}
  >
    <div className="bar-fill" style={{ width: `${Math.min(Math.max(pct, 0), 100)}%` }} />
  </div>
);
