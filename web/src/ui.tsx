import type { ComponentChildren } from 'preact';
import { pushToast, type NumberStatus } from './api';

export function Panel({
  title,
  src,
  right,
  tabs,
  pad,
  list,
  listTall,
  children,
}: {
  title: string;
  src?: string;
  right?: ComponentChildren;
  tabs?: ComponentChildren;
  pad?: boolean;
  list?: boolean;
  listTall?: boolean;
  children: ComponentChildren;
}) {
  const pbClass = `pb${pad ? ' pad' : ''}${list ? ' list' : ''}${listTall ? ' list-tall' : ''}`;
  return (
    <div class="panel">
      <div class="ph">
        <span>
          {title} {src ? <span class="src">{src}</span> : null}
        </span>
        {right ? <span class="btns">{right}</span> : null}
      </div>
      {tabs}
      <div class={pbClass}>{children}</div>
    </div>
  );
}

export function Card({
  label,
  value,
  sub,
  tone,
  action,
  className,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: 'pos' | 'neg' | 'muted';
  action?: ComponentChildren;
  className?: string;
}) {
  return (
    <div class={`card${className ? ` ${className}` : ''}`}>
      <div class="k">{label}</div>
      <div class={`v${tone ? ` ${tone}` : ''}`}>
        {value}
        {action}
      </div>
      {sub ? <div class="sub">{sub}</div> : null}
    </div>
  );
}

export function Badge({
  kind = 'off',
  children,
}: {
  kind?: 'ok' | 'bad' | 'info' | 'warn' | 'off';
  children: ComponentChildren;
}) {
  return <span class={`badge ${kind}`}>{children}</span>;
}

export function StatusBadge({ status }: { status: NumberStatus }) {
  switch (status) {
    case 'waiting':
      return <Badge kind="warn">waiting</Badge>;
    case 'received':
      return <Badge kind="ok">received</Badge>;
    case 'completed':
      return <Badge kind="info">done</Badge>;
    case 'cancelled':
      return <Badge kind="off">cancelled</Badge>;
    case 'expired':
      return <Badge kind="bad">expired</Badge>;
  }
}

export function fmtMoney(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return '—';
  return val < 0 ? `-$${Math.abs(val).toFixed(2)}` : `$${val.toFixed(2)}`;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

export function fmtTime(ts: number | null | undefined): string {
  if (!ts) return '—';
  const d = new Date(ts);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}

export function fmtDateTime(ts: number | null | undefined): string {
  if (!ts) return '—';
  const d = new Date(ts);
  return `${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${fmtTime(ts)}`;
}

export function fmtCountdown(expiresAt: number, now: number): string {
  const diff = Math.max(0, Math.floor((expiresAt - now) / 1000));
  const m = Math.floor(diff / 60);
  const s = diff % 60;
  return `${m}:${pad2(s)}`;
}

export function fmtDuration(start: number, end: number | null): string {
  if (!end) return '—';
  const sec = Math.max(0, Math.floor((end - start) / 1000));
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  if (m < 60) return `${m}m ${pad2(sec % 60)}s`;
  return `${Math.floor(m / 60)}h ${pad2(m % 60)}m`;
}

export function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const onCopy = () => {
    navigator.clipboard
      .writeText(text)
      .then(() => pushToast(`Copied ${text}`, 'ok'))
      .catch(() => pushToast('Clipboard blocked by browser. Select and copy manually.', 'err'));
  };
  return (
    <button type="button" class="copybtn" onClick={onCopy} title={`Copy ${text}`}>
      {label}
    </button>
  );
}
