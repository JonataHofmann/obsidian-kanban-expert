import { c } from '../helpers';

export function ItemLabel({ label }: { label?: string }) {
  if (!label) return null;

  return (
    <div className={c('item-label')}>
      <svg
        className={c('item-label-icon')}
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
        <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
        <line x1="4" y1="22" x2="4" y2="15" />
      </svg>
      <span className={c('item-label-text')}>{label}</span>
    </div>
  );
}
