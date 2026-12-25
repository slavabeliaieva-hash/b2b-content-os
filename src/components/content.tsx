import { AlertTriangle, Check as CheckIcon, Copy, XCircle } from 'lucide-react';
import { Fragment, useState } from 'react';
import { findPlaceholders } from '../engine/text';
import { pillarInfo } from '../engine/pillars';
import { platformLabel } from '../engine/platforms';
import type { Analysis, CheckStatus } from '../engine/analyze';
import type { ItemStatus, PillarKind, Platform } from '../engine/types';
import { useToast } from '../state/context';
import { Button } from './ui';

/** Letter marks rather than brand logos, which are trademarks. */
export function PlatformMark({ platform, className = '' }: { platform: Platform; className?: string }) {
  return (
    <span title={platformLabel[platform]} className={`inline-grid h-5 min-w-5 shrink-0 place-items-center rounded-[3px] px-0.5 text-[0.6875rem] leading-none font-bold ${platform === 'linkedin' ? 'bg-[#0a5cad] text-white' : 'bg-ink text-canvas'} ${className}`}>
      <span aria-hidden="true">{platform === 'linkedin' ? 'in' : 'X'}</span>
      <span className="sr-only">{platformLabel[platform]}</span>
    </span>
  );
}

export function PillarTag({ kind }: { kind: PillarKind }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[0.8125rem] text-muted">
      <span aria-hidden="true" className="size-2.5 rounded-[2px]" style={{ background: pillarInfo[kind].color }} />
      {pillarInfo[kind].label}
    </span>
  );
}

export const statusLabel: Record<ItemStatus, string> = { draft: 'Draft', ready: 'Ready', published: 'Published' };

export function StatusTag({ status }: { status: ItemStatus }) {
  const style = { draft: 'border-field/60 text-muted', ready: 'border-good text-good', published: 'border-transparent bg-raised text-ink' }[status];
  return <span className={`inline-block rounded-full border px-2 py-0.5 text-xs font-medium ${style}`}>{statusLabel[status]}</span>;
}

/** Shows [placeholders] with a marker highlight, so nobody publishes one by accident. */
export function Highlighted({ text }: { text: string }) {
  const marks = findPlaceholders(text);
  if (!marks.length) return <>{text}</>;
  const pieces = text.split(/(\[[^\]\n]+\])/g);
  return <>{pieces.map((p, i) => <Fragment key={i}>{i % 2 ? <mark className="rounded-[2px] bg-marker px-0.5 text-marker-ink">{p}</mark> : p}</Fragment>)}</>;
}

export function CopyButton({ text, label = 'Copy', variant = 'secondary' }: { text: string; label?: string; variant?: 'primary' | 'secondary' | 'quiet' }) {
  const toast = useToast();
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1600);
    } catch {
      toast({ message: 'The browser blocked copying. Select the text and copy it by hand.' });
    }
  };
  return (
    <Button variant={variant} onClick={copy}>
      {done ? <CheckIcon size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
      <span aria-live="polite">{done ? 'Copied' : label}</span>
    </Button>
  );
}

const icons: Record<CheckStatus, { icon: typeof CheckIcon; className: string; label: string }> = {
  pass: { icon: CheckIcon, className: 'text-good', label: 'Passed' },
  warn: { icon: AlertTriangle, className: 'text-warn', label: 'Worth a look' },
  fail: { icon: XCircle, className: 'text-bad', label: 'Needs fixing' },
};

export function CheckList({ analysis }: { analysis: Analysis }) {
  const passed = analysis.checks.filter((c) => c.status === 'pass').length;
  return (
    <div>
      <p className="mb-3 text-sm"><strong className="font-semibold">{passed} of {analysis.checks.length}</strong> <span className="text-muted">checks passed</span></p>
      <ul className="space-y-3">
        {analysis.checks.map((c) => {
          const { icon: Icon, className, label } = icons[c.status];
          return (
            <li key={c.id} className="flex gap-2.5 text-sm">
              <Icon size={17} className={`mt-0.5 shrink-0 ${className}`} aria-label={label} />
              <div className="min-w-0">
                <p className="font-medium">{c.label}</p>
                <p className="text-[0.8125rem] leading-snug break-words text-muted">{c.detail}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
