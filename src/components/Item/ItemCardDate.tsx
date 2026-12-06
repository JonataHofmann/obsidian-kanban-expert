import { moment } from 'obsidian';
import { setIcon } from 'obsidian';
import { useEffect, useRef } from 'preact/hooks';
import { StateManager } from 'src/StateManager';
import { t } from 'src/lang/helpers';

import { c } from '../helpers';
import { DateColor, Item } from '../types';

interface ItemCardDateProps {
  item: Item;
  stateManager: StateManager;
  getDateColor: (date: moment.Moment) => DateColor;
}

export type DueStatus = 'overdue' | 'soon' | 'ok';

/** Overdue once today is past the date; "soon" from 2 days before it. */
export function getDueStatus(date: moment.Moment | Date): DueStatus {
  const days = moment(date).startOf('day').diff(moment().startOf('day'), 'days');
  if (days < 0) return 'overdue';
  if (days <= 2) return 'soon';
  return 'ok';
}

export function dueStatusLabel(status: DueStatus) {
  if (status === 'overdue') return t('Overdue');
  if (status === 'soon') return t('Due soon');
  return t('On time');
}

/** Calendar icon + date, shown on its own row below the card's badges. */
export function ItemCardDate({ item, stateManager, getDateColor }: ItemCardDateProps) {
  const iconRef = useRef<HTMLSpanElement>(null);
  const displayFormat = stateManager.useSetting('card-date-format') as string;
  const date = item.data.metadata.date;
  const time = item.data.metadata.time;
  const status = date ? getDueStatus(date) : null;
  const color = date && status === 'ok' ? getDateColor(time ?? date) : null;

  useEffect(() => {
    if (iconRef.current) setIcon(iconRef.current, 'lucide-calendar');
  }, []);

  if (!date) return null;

  return (
    <div
      className={`${c('item-card-date')} is-${status}`}
      style={
        color && { '--date-color': color.color, '--date-background-color': color.backgroundColor }
      }
    >
      <span ref={iconRef} className={c('item-card-date-icon')} />
      <span>{date.format(displayFormat)}</span>
      <span className={c('item-card-date-status')}>· {dueStatusLabel(status)}</span>
    </div>
  );
}
