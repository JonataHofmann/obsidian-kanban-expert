import { describe, expect, it } from 'vitest';

import { parseTitleMetadata } from './titleMetadata';

describe('parseTitleMetadata', () => {
  it.each([
    ['! a', 'low'],
    ['!! a', 'medium'],
    ['!!! a', 'high'],
  ])('maps %j to %s priority', (input, priority) => {
    expect(parseTitleMetadata(input)).toEqual({ priority, label: undefined, title: 'a' });
  });

  it('parses a label', () => {
    expect(parseTitleMetadata('[FLOW] Implementar autenticação OAuth')).toEqual({
      priority: undefined,
      label: 'FLOW',
      title: 'Implementar autenticação OAuth',
    });
  });

  it('parses priority and label together', () => {
    expect(parseTitleMetadata('!!! [FLOW] Corrigir falha')).toEqual({
      priority: 'high',
      label: 'FLOW',
      title: 'Corrigir falha',
    });
    expect(parseTitleMetadata('! [PSIA] Criar tela').label).toBe('PSIA');
    expect(parseTitleMetadata('!! [WALLET] x').priority).toBe('medium');
  });

  it('keeps multi-line bodies', () => {
    expect(parseTitleMetadata('!! [A] first\nsecond').title).toBe('first\nsecond');
  });

  it('leaves plain titles untouched', () => {
    for (const t of ['Plain', '', 'a ! b', 'a [X] b', '!!!! four', '!nospace', '![img](x.png)']) {
      expect(parseTitleMetadata(t)).toEqual({ title: t });
    }
  });

  it('does not treat links or wikilinks as labels', () => {
    for (const t of ['[[Note]] text', '[text](http://x) y', '[ref][1] y', '[ ] empty', '[] x']) {
      expect(parseTitleMetadata(t)).toEqual({ title: t });
    }
  });

  it('only reads metadata at the start', () => {
    expect(parseTitleMetadata('Title !!! [FLOW]')).toEqual({ title: 'Title !!! [FLOW]' });
  });

  it('does not mutate the input (edit keeps the full title)', () => {
    const raw = '!!! [FLOW] Task';
    parseTitleMetadata(raw);
    expect(raw).toBe('!!! [FLOW] Task');
  });
});
