import { formatDateTime, statusLabel } from '@/format.js';

export default function Timeline({ events, fundType }) {
  return (
    <ol aria-label="Application history">
      {events.map((e, i) => (
        <li key={e.id} className="relative grid grid-cols-[auto_1fr] gap-x-3 pb-6 last:pb-0">
          <span aria-hidden="true" className="relative z-10 mt-1.5 size-3 rounded-full bg-primary ring-4 ring-background" />
          {i < events.length - 1 && <span aria-hidden="true" className="absolute left-[5.5px] top-4 -bottom-1.5 w-px bg-border" />}
          <div>
            <p className="font-bold">{statusLabel(e.status, fundType)}</p>
            <p className="text-sm text-muted-foreground">
              <time dateTime={e.createdAt}>{formatDateTime(e.createdAt)}</time>
            </p>
            {e.note && <p className="mt-1 max-w-[60ch]">{e.note}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
