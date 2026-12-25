import { X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

const cx = (...classes: (string | false | undefined)[]) => classes.filter(Boolean).join(' ');

type Variant = 'primary' | 'secondary' | 'quiet' | 'danger';
const variants: Record<Variant, string> = {
  primary: 'bg-accent text-accent-ink hover:opacity-90',
  secondary: 'border border-field/60 bg-surface hover:border-ink',
  quiet: 'hover:bg-raised',
  danger: 'text-bad hover:bg-bad/10',
};

export const buttonClass = (variant: Variant = 'secondary', extra = '') =>
  cx('inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium whitespace-nowrap transition-colors disabled:opacity-50', variants[variant], extra);

export function Button({ variant = 'secondary', className, type = 'button', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type={type} className={buttonClass(variant, className)} {...rest} />;
}

export function IconButton({ label, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button type="button" aria-label={label} title={label} className={cx('inline-grid size-10 shrink-0 place-items-center rounded-md hover:bg-raised disabled:opacity-40', className)} {...rest} />;
}

const control = 'w-full rounded-md border border-field/70 bg-surface px-3 py-2 text-base placeholder:text-muted/80 hover:border-field sm:text-sm';

interface FieldProps {
  label: string;
  hint?: string;
  children: (id: string, describedBy?: string) => ReactNode;
}

export function Field({ label, hint, children }: FieldProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">{label}</label>
      {children(id, hint ? `${id}-hint` : undefined)}
      {hint && <p id={`${id}-hint`} className="mt-1 text-[0.8125rem] text-muted">{hint}</p>}
    </div>
  );
}

type Labelled = { label: string; hint?: string };

export function TextField({ label, hint, className, ...rest }: Labelled & InputHTMLAttributes<HTMLInputElement>) {
  return <Field label={label} hint={hint}>{(id, d) => <input id={id} aria-describedby={d} className={cx(control, className)} {...rest} />}</Field>;
}

export function TextArea({ label, hint, className, ...rest }: Labelled & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <Field label={label} hint={hint}>{(id, d) => <textarea id={id} aria-describedby={d} className={cx(control, 'field-sizing-content min-h-20', className)} {...rest} />}</Field>;
}

export function SelectField({ label, hint, className, children, ...rest }: Labelled & SelectHTMLAttributes<HTMLSelectElement>) {
  return <Field label={label} hint={hint}>{(id, d) => <select id={id} aria-describedby={d} className={cx(control, 'h-10', className)} {...rest}>{children}</select>}</Field>;
}

/** Text input for comma-separated lists. Keeps what you type until you leave the field. */
export function ListField({ label, hint, value, onChange, placeholder }: Labelled & { value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft !== null) onChange([...new Set(draft.split(',').map((s) => s.trim()).filter(Boolean))]);
    setDraft(null);
  };
  return <TextField label={label} hint={hint} placeholder={placeholder} value={draft ?? value.join(', ')} onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === 'Enter' && commit()} />;
}

export function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const name = useId();
  return (
    <fieldset className="inline-flex max-w-full rounded-md bg-raised p-1">
      <legend className="sr-only">{label}</legend>
      {options.map((o) => (
        <label key={o.value} className="cursor-pointer rounded-[5px] px-3 py-1.5 text-sm text-muted has-checked:bg-surface has-checked:font-medium has-checked:text-ink has-checked:shadow-xs has-focus-visible:outline-2 has-focus-visible:outline-accent">
          <input type="radio" name={name} className="sr-only" checked={value === o.value} onChange={() => onChange(o.value)} />
          {o.label}
        </label>
      ))}
    </fieldset>
  );
}

export function Dialog({ title, open, onClose, children, wide }: { title: string; open: boolean; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);
  return (
    <dialog ref={ref} aria-labelledby={titleId} onClose={onClose} onMouseDown={(e) => e.target === ref.current && onClose()}
      className={cx('m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] overflow-y-auto rounded-lg bg-surface text-ink shadow-2xl', wide ? 'max-w-3xl' : 'max-w-lg')}>
      {open && (
        <div className="p-5 sm:p-7">
          <div className="mb-5 flex items-start justify-between gap-4">
            <h2 id={titleId} className="font-serif text-2xl leading-tight">{title}</h2>
            <IconButton label="Close" onClick={onClose} className="-mt-1.5 -mr-2"><X size={18} /></IconButton>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

export function PageHeader({ title, intro, actions }: { title: string; intro: string; actions?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <div className="max-w-2xl">
        <h1 className="font-serif text-[2.125rem] leading-[1.1] tracking-[-0.015em] sm:text-[2.625rem]">{title}</h1>
        <p className="mt-2.5 text-base text-muted">{intro}</p>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Section({ title, aside, children, className }: { title: string; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={className}>
      <div className="mb-3 flex min-h-10 flex-wrap items-center justify-between gap-2 border-b border-line pb-1.5">
        <h2 className="font-serif text-[1.375rem] leading-tight">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function EmptyState({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-field/60 px-6 py-12 text-center">
      <p className="font-serif text-xl">{title}</p>
      <div className="mx-auto mt-2 max-w-md text-muted">{children}</div>
    </div>
  );
}
