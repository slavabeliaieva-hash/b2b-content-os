import { Download, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { download } from '../components/download';
import { Button, Dialog, PageHeader, Section, Segmented } from '../components/ui';
import { createDemoWorkspace } from '../data/demo';
import { todayISO } from '../engine/dates';
import type { Workspace } from '../engine/types';
import { useStore, useToast } from '../state/context';
import { applyTheme, getTheme, type Theme } from '../state/theme';
import { createBlankWorkspace, parseWorkspace, serializeWorkspace } from '../state/workspace';

type Pending = { title: string; body: string; action: string; workspace: Workspace; to: string };

export function SettingsPage() {
  const { workspace, replace } = useStore();
  const toast = useToast();
  const navigate = useNavigate();
  const file = useRef<HTMLInputElement>(null);
  const [theme, setTheme] = useState<Theme>(getTheme);
  const [error, setError] = useState('');
  const [pending, setPending] = useState<Pending | null>(null);

  const confirm = () => {
    if (!pending) return;
    const before = workspace;
    replace(pending.workspace);
    setPending(null);
    toast({ message: 'Workspace replaced.', action: { label: 'Undo', run: () => replace(before) } });
    navigate(pending.to);
  };

  const importFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const chosen = e.target.files?.[0];
    e.target.value = '';
    if (!chosen) return;
    try {
      const next = parseWorkspace(await chosen.text());
      setError('');
      setPending({ title: 'Restore this backup?', body: `It contains ${next.items.length} posts for ${next.profile.company || 'an unnamed company'} and replaces everything in this browser.`, action: 'Restore backup', workspace: next, to: '/' });
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'The file could not be read.');
    }
  };

  return (
    <>
      <PageHeader title="Settings and data" intro="Your work is stored in this browser and is never sent to a server. Download a backup to keep it safe or move it to another computer." />
      <div className="max-w-2xl space-y-12">
        <Section title="Appearance"><Segmented label="Theme" value={theme} onChange={(t) => { setTheme(t); applyTheme(t); }} options={[{ value: 'system', label: 'System' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} /></Section>
        <Section title="Backup">
          <p className="mb-4 text-muted">One JSON file with your strategy, voice, topics and all posts.</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => download(`b2b-content-os-${todayISO()}.json`, serializeWorkspace(workspace), 'application/json')}><Download size={16} aria-hidden /> Download backup</Button>
            <Button onClick={() => file.current?.click()}><Upload size={16} aria-hidden /> Restore from file</Button>
            <input ref={file} type="file" accept="application/json,.json" className="hidden" aria-label="Backup file" onChange={importFile} />
          </div>
          {error && <p role="alert" className="mt-3 text-sm text-bad">{error}</p>}
        </Section>
        <Section title="Start over">
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setPending({ title: 'Load the sample data?', body: 'This replaces everything in this browser with the fictional company Millrace.', action: 'Load sample data', workspace: createDemoWorkspace(), to: '/' })}>Load sample data</Button>
            <Button variant="danger" onClick={() => setPending({ title: 'Clear this workspace?', body: `This deletes your strategy, voice settings and ${workspace.items.length} posts from this browser. Download a backup first if you may need them.`, action: 'Clear workspace', workspace: createBlankWorkspace(), to: '/strategy' })}>Clear workspace</Button>
          </div>
        </Section>
      </div>
      <Dialog open={pending !== null} onClose={() => setPending(null)} title={pending?.title ?? ''}>
        <p className="text-muted">{pending?.body}</p>
        <div className="mt-6 flex justify-end gap-2"><Button onClick={() => setPending(null)}>Cancel</Button><Button variant="primary" onClick={confirm}>{pending?.action}</Button></div>
      </Dialog>
    </>
  );
}
