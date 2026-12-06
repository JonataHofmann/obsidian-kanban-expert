export type ItemPriority = 'low' | 'medium' | 'high';

export interface TitleMetadata {
  /** Priority parsed from leading `!`, `!!` or `!!!`. */
  priority?: ItemPriority;
  /** Text found in the leading `[LABEL]`. */
  label?: string;
  /** Title with the metadata prefix removed. For display only; never persist it. */
  title: string;
}

const PRIORITIES: ItemPriority[] = ['low', 'medium', 'high'];

// Optional `!{1,3}` followed by whitespace, then an optional `[label]` followed by
// whitespace/end. `[[wikilink]]`, `[text](url)` and `[text][ref]` are not labels.
const TITLE_METADATA_REGEX =
  /^(?:(!{1,3})(?:[ \t]+|$))?(?:\[([^[\]\n]*[^[\]\s][^[\]\n]*)\](?![([:])(?:[ \t]+|$))?/;

/**
 * Single source of truth for interpreting the visual metadata of a card title.
 * Only the very start of the title is considered.
 */
export function parseTitleMetadata(rawTitle: string): TitleMetadata {
  const input = rawTitle ?? '';
  const match = TITLE_METADATA_REGEX.exec(input);

  if (!match || match[0] === '') return { title: input };

  const [full, bangs, label] = match;

  return {
    priority: bangs ? PRIORITIES[bangs.length - 1] : undefined,
    label: label?.trim() || undefined,
    title: input.slice(full.length),
  };
}

export function hasTitleMetadata(meta: TitleMetadata) {
  return !!(meta.priority || meta.label);
}
