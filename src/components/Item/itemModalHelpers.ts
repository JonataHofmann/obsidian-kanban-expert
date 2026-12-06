import { moment } from 'obsidian';

export interface ItemComment {
  date: string;
  text: string;
}

export interface ParsedItem {
  title: string;
  description: string;
  comments: ItemComment[];
}

// A card is stored as plain markdown:
//
//   Title
//   Description lines...
//
//   > [!comment] 2026-12-05 21:30
//   > Comment text
//
// The first line is the title, `> [!comment]` callouts are comments,
// and everything else is the description.
const commentHeaderRE = /^>\s*\[!comment\]\s*(.*)$/i;

export function parseItem(titleRaw: string): ParsedItem {
  const lines = titleRaw.split('\n');
  const title = lines[0] ?? '';
  const rest = lines.slice(1);

  const description: string[] = [];
  const comments: ItemComment[] = [];

  for (let i = 0; i < rest.length; i++) {
    const header = rest[i].match(commentHeaderRE);

    if (!header) {
      description.push(rest[i]);
      continue;
    }

    const body: string[] = [];
    while (i + 1 < rest.length && /^>/.test(rest[i + 1]) && !commentHeaderRE.test(rest[i + 1])) {
      body.push(rest[i + 1].replace(/^>\s?/, ''));
      i++;
    }

    comments.push({ date: header[1].trim(), text: body.join('\n').trim() });
  }

  return { title, description: description.join('\n').trim(), comments };
}

export function serializeItem({ title, description, comments }: ParsedItem): string {
  const head = title.replace(/\s*\n\s*/g, ' ').trim();
  const parts: string[] = [description.trim() ? `${head}\n${description.trim()}` : head];

  comments.forEach((comment) => {
    const body = comment.text.split('\n').map((line) => `> ${line}`.trimEnd());
    parts.push([`> [!comment] ${comment.date}`, ...body].join('\n'));
  });

  // Blank lines keep consecutive blockquotes from merging
  return parts.join('\n\n').trim();
}

const COMMENT_STORAGE_FORMAT = 'YYYY-MM-DD HH:mm';

export function formatCommentDate(d = new Date()) {
  return moment(d).format(COMMENT_STORAGE_FORMAT);
}

/** Shows a stored comment date using the board's date/time display format. */
export function displayCommentDate(stored: string, displayFormat: string) {
  const parsed = moment(stored, COMMENT_STORAGE_FORMAT, true);
  return parsed.isValid() ? parsed.format(displayFormat) : stored;
}

/** Display-only: just the card title (first line), plus how many comments the card has. */
export function stripComments(raw: string): { text: string; count: number } {
  const { title, comments } = parseItem(raw ?? '');
  return { text: title, count: comments.length };
}
