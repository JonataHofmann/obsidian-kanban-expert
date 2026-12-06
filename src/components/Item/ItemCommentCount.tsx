import { c } from '../helpers';

export function ItemCommentCount({ count }: { count: number }) {
  if (!count) return null;

  return (
    <div className={c('item-comment-count')} aria-label={`${count}`}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="12"
        height="12"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
      <span>{count}</span>
    </div>
  );
}
