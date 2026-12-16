import { describe, expect, it, vi } from 'vitest';

import { parseItem, serializeItem, stripComments } from './itemModalHelpers';

vi.mock('obsidian', () => ({ moment: () => ({}) }));

describe('item tasks', () => {
  const raw =
    'Title\nDesc\n\n> [!tasks]\n> - [x] one\n> - [ ] two\n\n> [!comment] 2026-12-05 21:30\n> hi';

  it('round-trips tasks, description and comments', () => {
    const parsed = parseItem(raw);
    expect(parsed.tasks).toEqual([
      { done: true, text: 'one' },
      { done: false, text: 'two' },
    ]);
    expect(parsed.description).toBe('Desc');
    expect(parsed.comments).toHaveLength(1);
    expect(serializeItem(parsed)).toBe(raw);
  });

  it('counts done/total', () => {
    expect(stripComments(raw)).toMatchObject({ tasksDone: 1, tasksTotal: 2, count: 1 });
  });
});
