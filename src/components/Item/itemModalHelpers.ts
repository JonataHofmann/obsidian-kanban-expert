import { moment } from 'obsidian';

export interface ItemComment {
  date: string;
  text: string;
}

export interface ItemTask {
  done: boolean;
  text: string;
}

export interface ParsedItem {
  title: string;
  tasks: ItemTask[];
  description: string;
  comments: ItemComment[];
}

// A card is stored as plain markdown:
//
//   Title
//   Description lines...
//
//   > [!tasks]
//   > - [ ] Open task
//   > - [x] Done task
//
//   > [!comment] 2026-12-05 21:30
//   > Comment text
//
// The first line is the title, `> [!comment]` callouts are comments,
// and everything else is the description.
const commentHeaderRE = /^>\s*\[!comment\]\s*(.*)$/i;
const tasksHeaderRE = /^>\s*\[!tasks\]\s*$/i;
const taskLineRE = /^>\s*[-*]\s*\[([ xX])\]\s?(.*)$/;

export function parseItem(titleRaw: string): ParsedItem {
  const lines = titleRaw.split('\n');
  const title = lines[0] ?? '';
  const rest = lines.slice(1);

  const description: string[] = [];
  const comments: ItemComment[] = [];
  const tasks: ItemTask[] = [];

  for (let i = 0; i < rest.length; i++) {
    if (tasksHeaderRE.test(rest[i])) {
      while (i + 1 < rest.length && /^>/.test(rest[i + 1]) && !commentHeaderRE.test(rest[i + 1])) {
        const task = rest[i + 1].match(taskLineRE);
        if (task) tasks.push({ done: task[1] !== ' ', text: task[2].trim() });
        i++;
      }
      continue;
    }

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

  return { title, tasks, description: description.join('\n').trim(), comments };
}

export function serializeItem({ title, tasks, description, comments }: ParsedItem): string {
  const head = title.replace(/\s*\n\s*/g, ' ').trim();
  const parts: string[] = [description.trim() ? `${head}\n${description.trim()}` : head];

  const validTasks = tasks.filter((task) => task.text.trim());
  if (validTasks.length) {
    parts.push(
      [
        '> [!tasks]',
        ...validTasks.map(
          (task) => `> - [${task.done ? 'x' : ' '}] ${task.text.replace(/\s*\n\s*/g, ' ').trim()}`
        ),
      ].join('\n')
    );
  }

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
export function stripComments(raw: string): {
  text: string;
  count: number;
  tasksDone: number;
  tasksTotal: number;
} {
  const { title, comments, tasks } = parseItem(raw ?? '');
  return {
    text: title,
    count: comments.length,
    tasksDone: tasks.filter((task) => task.done).length,
    tasksTotal: tasks.length,
  };
}
