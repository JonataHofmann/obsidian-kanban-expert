import { EditorView } from '@codemirror/view';
import { Modal, moment, setIcon } from 'obsidian';
import { render } from 'preact';
import { createPortal, unmountComponentAtNode } from 'preact/compat';
import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Path } from 'src/dnd/types';
import { buildLinkToDailyNote } from 'src/helpers';
import { t } from 'src/lang/helpers';

import { MarkdownEditor } from '../Editor/MarkdownEditor';
import { MarkdownRenderer } from '../MarkdownRenderer/MarkdownRenderer';
import { KanbanContext, KanbanContextProps } from '../context';
import { c, escapeRegExpStr } from '../helpers';
import { Item } from '../types';
import { dueStatusLabel, getDueStatus } from './ItemCardDate';
import { constructDatePicker } from './helpers';
import {
  ItemComment,
  ItemTask,
  displayCommentDate,
  formatCommentDate,
  parseItem,
  serializeItem,
} from './itemModalHelpers';

interface ItemModalContentProps {
  item: Item;
  titleHost: HTMLElement;
  path: Path;
  context: KanbanContextProps;
  modalEl: HTMLElement;
  close: () => void;
}

function ItemModalContent({
  item,
  titleHost,
  path,
  context,
  modalEl,
  close,
}: ItemModalContentProps) {
  const { stateManager, boardModifiers } = context;
  const dateRegEx = useMemo(() => {
    const trigger = stateManager.getSetting('date-trigger') as string;
    const linked = stateManager.getSetting('link-date-to-daily-note');
    const contentMatch = linked ? '(?:\\[[^\\]]+\\]\\([^)]+\\)|\\[\\[[^\\]]+\\]\\])' : '{[^}]+}';
    return new RegExp(`(^|\\s)${escapeRegExpStr(trigger)}${contentMatch}`);
  }, [stateManager]);

  // The date token lives in the title line; edit it separately from the title text
  const initial = useMemo(() => {
    const parsed = parseItem(item.data.titleRaw);
    return { ...parsed, title: parsed.title.replace(dateRegEx, '').trim() };
  }, [item, dateRegEx]);

  const [title, setTitle] = useState(initial.title);
  const dateDisplayFormat = stateManager.useSetting('date-display-format') as string;
  const [date, setDate] = useState<Date | null>(item.data.metadata.date?.toDate() ?? null);
  const calendarIconRef = useRef<HTMLSpanElement>(null);
  const dateButtonRef = useRef<HTMLButtonElement>(null);
  const commentDisplayFormat = stateManager.useSetting('date-time-display-format') as string;
  const [comments, setComments] = useState<ItemComment[]>(initial.comments);
  const [newComment, setNewComment] = useState('');
  const [tasks, setTasks] = useState<ItemTask[]>(initial.tasks);
  const [newTask, setNewTask] = useState('');
  const [showTasks, setShowTasks] = useState(initial.tasks.length > 0);
  const checklistIconRef = useRef<HTMLSpanElement>(null);
  const newTaskRef = useRef<HTMLInputElement>(null);
  const [showComments, setShowComments] = useState(false);
  const descriptionRef = useRef(initial.description);
  const [description, setDescription] = useState(initial.description);
  const [editingDescription, setEditingDescription] = useState(!initial.description.trim());
  const descriptionEditIconRef = useRef<HTMLSpanElement>(null);

  const commitDescription = useCallback(() => {
    setDescription(descriptionRef.current);
    setEditingDescription(false);
  }, []);

  useEffect(() => {
    if (descriptionEditIconRef.current) setIcon(descriptionEditIconRef.current, 'lucide-pencil');
  }, [editingDescription]);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const [editingTitle, setEditingTitle] = useState(false);
  const savedRawRef = useRef(item.data.titleRaw);

  useEffect(() => {
    if (editingTitle) {
      titleInputRef.current?.focus();
      titleInputRef.current?.select();
    }
  }, [editingTitle]);

  const commitTitle = useCallback(() => {
    setEditingTitle(false);
    if (!title.trim()) setTitle(initial.title);
  }, [title, initial]);

  useEffect(() => {
    if (calendarIconRef.current) setIcon(calendarIconRef.current, 'lucide-calendar-check');
  }, []);

  const openDatePicker = useCallback(() => {
    const rect = dateButtonRef.current.getBoundingClientRect();
    const picker = constructDatePicker(
      modalEl.win,
      stateManager,
      { x: rect.left, y: rect.bottom + 4 },
      (dates) => setDate(dates[0] ?? null),
      date ?? undefined
    );
    // Render above the modal
    picker.addClass(c('date-picker-above-modal'));
  }, [modalEl, stateManager, date]);

  useEffect(() => {
    modalEl.toggleClass('is-comments-open', showComments);
  }, [modalEl, showComments]);

  const addComment = useCallback(() => {
    const text = newComment.trim();
    if (!text) return;
    setComments((prev) => [...prev, { date: formatCommentDate(), text }]);
    setNewComment('');
  }, [newComment]);

  useEffect(() => {
    if (checklistIconRef.current) setIcon(checklistIconRef.current, 'lucide-list-checks');
  }, [showTasks]);

  const addTask = useCallback(() => {
    const text = newTask.trim();
    if (!text) return;
    setTasks((prev) => [...prev, { done: false, text }]);
    setNewTask('');
  }, [newTask]);

  // Every change is persisted automatically (debounced); the latest state is read from a ref
  const latestRef = useRef({ title, date, tasks, showTasks, comments, newTask, newComment });
  latestRef.current = { title, date, tasks, showTasks, comments, newTask, newComment };
  const timerRef = useRef<number | null>(null);

  const persist = useCallback(
    (flushPending: boolean) => {
      const cur = latestRef.current;
      const pendingTask = flushPending && cur.showTasks ? cur.newTask.trim() : '';
      const allTasks = !cur.showTasks
        ? []
        : pendingTask
          ? [...cur.tasks, { done: false, text: pendingTask }]
          : cur.tasks;
      const pendingComment = flushPending ? cur.newComment.trim() : '';
      const allComments = pendingComment
        ? [...cur.comments, { date: formatCommentDate(), text: pendingComment }]
        : cur.comments;

      let head = cur.title.trim() || initial.title;
      if (cur.date) {
        const dateFormat = stateManager.getSetting('date-format');
        const formatted = moment(cur.date).format(dateFormat);
        const wrapped = stateManager.getSetting('link-date-to-daily-note')
          ? buildLinkToDailyNote(stateManager.app, formatted)
          : `{${formatted}}`;
        head = `${head} ${stateManager.getSetting('date-trigger')}${wrapped}`;
      }

      const next = serializeItem({
        title: head,
        tasks: allTasks,
        description: descriptionRef.current,
        comments: allComments,
      });

      if (next !== savedRawRef.current) {
        savedRawRef.current = next;
        boardModifiers.updateItem(path, stateManager.updateItemContent(item, next));
      }
    },
    [initial, item, path, boardModifiers, stateManager]
  );

  const scheduleSave = useCallback(() => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      persist(false);
    }, 400);
  }, [persist]);

  const mountedRef = useRef(false);
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    scheduleSave();
  }, [title, date, tasks, showTasks, comments, editingTitle, scheduleSave]);

  // Flush anything pending when the modal closes
  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      persist(true);
    },
    [persist]
  );

  // Enter inserts a new line; Mod+Enter saves
  const onEnter = useCallback(
    (_cm: EditorView, mod: boolean) => {
      if (mod) {
        commitDescription();
        return true;
      }
      return false;
    },
    [commitDescription]
  );

  const onEscape = useCallback(() => {
    close();
    return true;
  }, [close]);

  return (
    <KanbanContext.Provider value={context}>
      {createPortal(
        editingTitle ? (
          <input
            ref={titleInputRef}
            type="text"
            className={c('item-modal-title')}
            value={title}
            onInput={(e) => setTitle((e.target as HTMLInputElement).value)}
            onBlur={commitTitle}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitTitle();
              } else if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                setTitle(initial.title);
                setEditingTitle(false);
              }
            }}
          />
        ) : (
          <span
            className={c('item-modal-title-text')}
            role="button"
            tabIndex={0}
            onClick={() => setEditingTitle(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setEditingTitle(true);
              }
            }}
          >
            {title}
          </span>
        ),
        titleHost
      )}
      <div className={c('item-modal-body')}>
        <div className={c('item-modal-columns')}>
          <div className={c('item-modal-main')}>
            <div className={c('item-modal-date-row')}>
              <button
                ref={dateButtonRef}
                className={`${c('item-modal-date-button')} ${date ? `is-${getDueStatus(date)}` : ''}`}
                aria-label={date ? t('Edit date') : t('Add date')}
                onClick={openDatePicker}
              >
                <span ref={calendarIconRef} className={c('item-modal-date-icon')} />
                <span>{date ? moment(date).format(dateDisplayFormat) : t('Add date')}</span>
                {date && <span>· {dueStatusLabel(getDueStatus(date))}</span>}
              </button>
              {date && (
                <button
                  className="clickable-icon"
                  aria-label={t('Remove date')}
                  onClick={() => setDate(null)}
                >
                  ×
                </button>
              )}
              {!showTasks && (
                <button
                  className={c('item-modal-date-button')}
                  onClick={() => {
                    setShowTasks(true);
                    setTimeout(() => newTaskRef.current?.focus(), 0);
                  }}
                >
                  <span ref={checklistIconRef} className={c('item-modal-date-icon')} />
                  <span>{t('Add checklist')}</span>
                </button>
              )}
            </div>

            {showTasks && (
              <>
                <div className={c('item-modal-label-row')}>
                  <label className={c('item-modal-label')}>
                    {t('Tasks')}
                    {tasks.length > 0 &&
                      ` (${tasks.filter((task) => task.done).length}/${tasks.length})`}
                  </label>
                  <button
                    className="clickable-icon"
                    aria-label={t('Remove checklist')}
                    onClick={() => {
                      setTasks([]);
                      setNewTask('');
                      setShowTasks(false);
                    }}
                  >
                    ×
                  </button>
                </div>
                <div className={c('item-modal-tasks')}>
                  {tasks.map((task, i) => (
                    <div className={c('item-modal-task')} key={i}>
                      <input
                        type="checkbox"
                        checked={task.done}
                        onChange={() =>
                          setTasks((prev) =>
                            prev.map((x, j) => (j === i ? { ...x, done: !x.done } : x))
                          )
                        }
                      />
                      <input
                        type="text"
                        className={`${c('item-modal-task-text')} ${task.done ? 'is-done' : ''}`}
                        value={task.text}
                        onInput={(e) => {
                          const text = (e.target as HTMLInputElement).value;
                          setTasks((prev) => prev.map((x, j) => (j === i ? { ...x, text } : x)));
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') e.preventDefault();
                        }}
                      />
                      <button
                        className="clickable-icon"
                        aria-label={t('Delete')}
                        onClick={() => setTasks((prev) => prev.filter((_, j) => j !== i))}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <input
                    ref={newTaskRef}
                    type="text"
                    className={c('item-modal-new-task')}
                    placeholder={t('Add a task...')}
                    value={newTask}
                    onInput={(e) => setNewTask((e.target as HTMLInputElement).value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        e.stopPropagation();
                        addTask();
                      }
                    }}
                  />
                </div>
              </>
            )}

            <div className={c('item-modal-label-row')}>
              <label className={c('item-modal-label')}>{t('Description')}</label>
              {editingDescription ? (
                <button className="mod-cta" onClick={commitDescription}>
                  {t('Save')}
                </button>
              ) : (
                <button
                  className="clickable-icon"
                  aria-label={t('Edit description')}
                  onClick={() => setEditingDescription(true)}
                >
                  <span ref={descriptionEditIconRef} />
                </button>
              )}
            </div>
            {editingDescription ? (
              <MarkdownEditor
                className={c('item-modal-input')}
                value={description}
                onEnter={onEnter}
                onEscape={onEscape}
                onSubmit={commitDescription}
                onChange={(update) => {
                  if (update.docChanged) {
                    descriptionRef.current = update.state.doc.toString();
                    scheduleSave();
                  }
                }}
              />
            ) : (
              <div className={c('item-modal-description')}>
                <MarkdownRenderer markdownString={description} />
              </div>
            )}
          </div>

          {showComments && (
            <div className={c('item-modal-side')}>
              <label className={c('item-modal-label')}>
                {t('Comments')} ({comments.length})
              </label>
              <textarea
                className={c('item-modal-new-comment')}
                placeholder={t('Add a comment...')}
                value={newComment}
                rows={3}
                onInput={(e) => setNewComment((e.target as HTMLTextAreaElement).value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    addComment();
                  }
                }}
              />
              <div className={c('item-modal-comment-actions')}>
                <button onClick={addComment} disabled={!newComment.trim()}>
                  {t('Add comment')}
                </button>
              </div>
              <div className={c('item-modal-comments')}>
                {comments.length === 0 && (
                  <div className={c('item-modal-comments-empty')}>{t('No comments yet')}</div>
                )}
                {comments
                  .map((comment, i) => ({ comment, i }))
                  .reverse()
                  .map(({ comment, i }) => (
                    <div className={c('item-modal-comment')} key={i}>
                      <div className={c('item-modal-comment-header')}>
                        <span>{displayCommentDate(comment.date, commentDisplayFormat)}</span>
                        <button
                          className="clickable-icon"
                          aria-label={t('Delete')}
                          onClick={() => setComments((prev) => prev.filter((_, j) => j !== i))}
                        >
                          ×
                        </button>
                      </div>
                      <div className={c('item-modal-comment-text')}>{comment.text}</div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>

        <div className={c('item-modal-actions')}>
          <button
            className={c('item-modal-toggle-comments')}
            onClick={() => setShowComments((v) => !v)}
          >
            {showComments ? t('Hide comments') : t('Show comments')} ({comments.length})
          </button>
        </div>
      </div>
    </KanbanContext.Provider>
  );
}

export class ItemModal extends Modal {
  constructor(
    private item: Item,
    private path: Path,
    private context: KanbanContextProps
  ) {
    super(context.view.app);
  }

  onOpen() {
    this.modalEl.addClass(c('item-modal'));
    this.titleEl.empty();

    render(
      <ItemModalContent
        item={this.item}
        titleHost={this.titleEl}
        path={this.path}
        context={this.context}
        modalEl={this.modalEl}
        close={() => this.close()}
      />,
      this.contentEl
    );
  }

  onClose() {
    unmountComponentAtNode(this.contentEl);
    this.contentEl.empty();
  }
}
