import { c } from '../helpers';

export function ItemTaskCount({ done, total }: { done: number; total: number }) {
  if (!total) return null;

  return (
    <div
      className={`${c('item-task-count')} ${done === total ? 'is-complete' : ''}`}
      aria-label={`${done}/${total}`}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="12"
        height="12"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <polyline points="9 11 12 14 22 4" />
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </svg>
      <span>
        {done}/{total}
      </span>
    </div>
  );
}
