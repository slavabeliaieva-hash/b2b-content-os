import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { App } from '../App';
import { ToastProvider } from '../components/ToastProvider';
import type { Workspace } from '../engine/types';
import { StoreProvider } from '../state/StoreProvider';
import { STORAGE_KEY } from '../state/workspace';

const open = (path: string) =>
  render(<MemoryRouter initialEntries={[path]}><StoreProvider><ToastProvider><App /></ToastProvider></StoreProvider></MemoryRouter>);
const stored = (): Workspace => JSON.parse(localStorage.getItem(STORAGE_KEY)!);

describe('app', () => {
  it.each([
    ['/', /planned for the next seven days/], ['/strategy', 'Content strategy'], ['/linkedin', 'LinkedIn studio'], ['/x', 'X studio'], ['/calendar', 'Content calendar'],
    ['/library', 'Library'], ['/voice', 'Brand voice'], ['/leads', 'Lead generation'], ['/settings', 'Settings and data'],
  ])('renders %s', (path, heading) => {
    open(path);
    expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
  });

  it('writes, edits, schedules and stores a post', async () => {
    const user = userEvent.setup();
    open('/linkedin?template=li-myth&topic=saas.pricing');
    const editor = screen.getByLabelText<HTMLTextAreaElement>('Post text');
    expect(editor.value).toContain('A cheaper starter plan brings in better customers');
    await user.clear(editor);
    await user.type(editor, 'My own words. What do you think?');
    await user.type(screen.getByLabelText('Publish date'), '2027-05-04');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(stored().items.find((i) => i.date === '2027-05-04')?.parts).toEqual(['My own words. What do you think?']));
    expect(screen.getByLabelText('Post text')).toHaveValue('My own words. What do you think?');
  });

  it('can undo a template change that replaced edited text', async () => {
    const user = userEvent.setup();
    open('/linkedin');
    const editor = screen.getByLabelText('Post text');
    await user.clear(editor);
    await user.type(editor, 'Precious');
    await user.click(screen.getByRole('button', { name: /Client case study/ }));
    expect(editor).not.toHaveValue('Precious');
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(editor).toHaveValue('Precious');
  });

  it('turns a LinkedIn post into an X thread', async () => {
    const user = userEvent.setup();
    open('/linkedin');
    await user.click(screen.getByRole('button', { name: /Turn into X thread/ }));
    expect(screen.getByRole('heading', { level: 1, name: 'X studio' })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Post 1 of/)).toBeInTheDocument();
  });

  it('sets up a new company and plans a month', async () => {
    const user = userEvent.setup();
    open('/');
    await user.click(screen.getByRole('button', { name: 'Start with your own company' }));
    expect(stored().items).toEqual([]);
    await user.type(screen.getByLabelText('Company name'), 'Acorn Books');
    await user.selectOptions(screen.getByLabelText('Industry'), 'fintech');
    await user.type(screen.getByLabelText('What you sell'), 'bookkeeping software.');
    await user.type(screen.getByLabelText('Who you talk to'), 'finance leads');
    await user.type(screen.getByLabelText('Where they work'), 'design studios');
    await user.type(screen.getByLabelText('You help them…'), 'close faster');
    await user.type(screen.getByLabelText('Unlike the usual options…'), 'it speaks plain English');
    await user.click(screen.getByRole('button', { name: 'Generate strategy' }));
    expect(screen.getByText(/^For finance leads at design studios, Acorn Books provides bookkeeping software to help them close faster/)).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Plan 30 days from this strategy' }));
    await user.click(within(screen.getByRole('dialog', { name: 'Plan 30 days' })).getByRole('button', { name: 'Plan 30 days' }));
    await waitFor(() => expect(stored().items.length).toBeGreaterThan(20));
    expect(stored().items.every((i) => i.topicId.startsWith('fintech.'))).toBe(true);
  });

  it('adds a custom topic that the studios can use', async () => {
    const user = userEvent.setup();
    open('/strategy');
    await user.click(screen.getByRole('button', { name: /Add your own topic/ }));
    const dialog = within(screen.getByRole('dialog', { name: 'Add your own topic' }));
    for (const box of dialog.getAllByRole('textbox')) await user.type(box, box.tagName === 'TEXTAREA' ? '1. Map it\n2. Move it\n3. Check it.' : 'data migration');
    await user.click(dialog.getByRole('button', { name: 'Save topic' }));
    expect(stored().customTopics[0]).toMatchObject({ name: 'data migration', steps: ['Map it', 'Move it', 'Check it'] });
  });

  it('restores nothing from a damaged backup', async () => {
    const user = userEvent.setup();
    open('/settings');
    await user.upload(screen.getByLabelText('Backup file'), new File(['{}'], 'x.json', { type: 'application/json' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('not a B2B Content OS backup');
  });
});
