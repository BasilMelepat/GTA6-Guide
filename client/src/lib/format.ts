const intFmt = new Intl.NumberFormat('en-US');
const moneyFmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

export const fmtInt = (n: number) => intFmt.format(n);
export const fmtMoney = (n: number) => moneyFmt.format(n);
export const fmtPct = (n: number) => `${n >= 99.95 || n === 0 ? n.toFixed(0) : n.toFixed(1)}%`;
export const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max);
