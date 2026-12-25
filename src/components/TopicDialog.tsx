import { useState, type FormEvent } from 'react';
import { newId } from '../engine/calendar';
import type { Topic } from '../engine/types';
import { Button, Dialog, TextArea, TextField } from './ui';

type TextKey = Exclude<keyof Topic, 'id' | 'steps' | 'custom'>;

const fields: { key: TextKey; label: string; placeholder: string; hint?: string }[] = [
  { key: 'name', label: 'Topic name', placeholder: 'Data migration' },
  { key: 'phrase', label: 'As it reads inside a sentence', placeholder: 'moving data to a new system' },
  { key: 'problem', label: 'What goes wrong', placeholder: 'the new system goes live with old, messy data' },
  { key: 'cost', label: 'What it leads to', placeholder: 'people stop trusting the numbers in week one' },
  { key: 'myth', label: 'What people wrongly believe', placeholder: 'migration is an IT task' },
  { key: 'truth', label: 'What you believe instead', placeholder: 'the people who use the data should decide what moves' },
  { key: 'metric', label: 'One number to watch', placeholder: 'records corrected after launch' },
  { key: 'metricWhy', label: 'Why that number matters', placeholder: 'it shows how clean the data was before the move' },
  { key: 'question', label: 'A question for your readers', placeholder: 'What did you decide not to migrate?' },
];

const tidy = (s: string) => s.trim().replace(/\.+$/, '');

export function TopicDialog({ topic, onClose, onSave }: { topic: Topic | 'new' | null; onClose: () => void; onSave: (t: Topic) => void }) {
  const source = topic && topic !== 'new' ? topic : null;
  const [form, setForm] = useState<Record<TextKey, string>>(() => Object.fromEntries(fields.map((f) => [f.key, source?.[f.key] ?? ''])) as Record<TextKey, string>);
  const [steps, setSteps] = useState(source?.steps.join('\n') ?? '');
  const [error, setError] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const list = steps.split('\n').map((s) => tidy(s.replace(/^\s*(?:\d+[.)]|[-•])\s*/, ''))).filter(Boolean);
    if (list.length < 3) return setError('Add at least three steps, one per line.');
    const text = Object.fromEntries(fields.map((f) => [f.key, f.key === 'question' ? form[f.key].trim() : tidy(form[f.key])])) as Record<TextKey, string>;
    onSave({ ...text, id: source?.id ?? `custom.${newId()}`, steps: list, custom: true });
  };

  return (
    <Dialog wide open={topic !== null} onClose={onClose} title={source ? 'Edit topic' : 'Add your own topic'}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-muted">Every template is built from these fields. Except for the name and the question, write them as they would read in the middle of a sentence: lowercase and without a full stop.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((f) => <TextField key={f.key} required label={f.label} placeholder={f.placeholder} value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />)}
        </div>
        <TextArea required label="Steps that fix it" hint="One per line, three to five steps, each starting with a verb." className="min-h-32" value={steps} onChange={(e) => { setSteps(e.target.value); setError(''); }} />
        {error && <p role="alert" className="text-sm text-bad">{error}</p>}
        <div className="flex justify-end gap-2"><Button onClick={onClose}>Cancel</Button><Button type="submit" variant="primary">Save topic</Button></div>
      </form>
    </Dialog>
  );
}
