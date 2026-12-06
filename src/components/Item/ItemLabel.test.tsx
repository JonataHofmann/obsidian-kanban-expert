// @vitest-environment jsdom
import { render } from 'preact';
import { describe, expect, it, vi } from 'vitest';

import { ItemLabel } from './ItemLabel';
import { parseTitleMetadata } from './titleMetadata';

vi.mock('../helpers', () => ({ c: (n: string) => `kanban-plugin__${n}` }));

function renderTitle(raw: string) {
  const meta = parseTitleMetadata(raw);
  const root = document.createElement('div');
  render(
    <div>
      <div class="title">{meta.title}</div>
      <ItemLabel label={meta.label} />
    </div>,
    root
  );
  return root;
}

describe('ItemLabel rendering', () => {
  it('renders flag + label below the title without brackets or priority marks', () => {
    const root = renderTitle('!!! [FLOW] Implementar autenticação OAuth');
    expect(root.querySelector('.title')?.textContent).toBe('Implementar autenticação OAuth');
    expect(root.querySelector('.kanban-plugin__item-label-text')?.textContent).toBe('FLOW');
    expect(root.querySelector('.kanban-plugin__item-label svg')).not.toBeNull();
    expect(root.textContent).not.toContain('[');
    expect(root.textContent).not.toContain('!');
  });

  it('renders nothing for cards without a label', () => {
    const root = renderTitle('Plain card');
    expect(root.querySelector('.kanban-plugin__item-label')).toBeNull();
    expect(root.querySelector('.title')?.textContent).toBe('Plain card');
  });
});
