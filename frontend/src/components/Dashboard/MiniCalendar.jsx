import { useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

function sameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export default function MiniCalendar({ selected, onSelect }) {
  const [cursor, setCursor] = useState(
    new Date(selected.getFullYear(), selected.getMonth(), 1),
  );
  const today = new Date();

  const firstWeekday = cursor.getDay();
  const daysInMonth = new Date(
    cursor.getFullYear(),
    cursor.getMonth() + 1,
    0,
  ).getDate();
  const cells = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  function changeMonth(delta) {
    setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + delta, 1));
  }

  return (
    <div className="rounded-xl border border-line p-4 bg-white select-none">
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          onClick={() => changeMonth(-1)}
          className="p-1 rounded-lg hover:bg-slate-100 text-slate-500"
        >
          <ChevronLeftIcon className="size-4" />
        </button>
        <span className="text-sm font-medium font-serif text-slate-800">
          {cursor.toLocaleString(undefined, { month: "long", year: "numeric" })}
        </span>
        <button
          type="button"
          onClick={() => changeMonth(1)}
          className="p-1 rounded-lg hover:bg-slate-100 text-slate-500"
        >
          <ChevronRightIcon className="size-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-slate-400 mb-1.5">
        {WEEKDAYS.map((d, i) => (
          <div key={i}>{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, idx) => {
          if (day === null) return <div key={idx} />;
          const cellDate = new Date(
            cursor.getFullYear(),
            cursor.getMonth(),
            day,
          );
          const isSelected = sameDay(cellDate, selected);
          const isToday = sameDay(cellDate, today);
          const isPast =
            cellDate <
            new Date(today.getFullYear(), today.getMonth(), today.getDate());

          return (
            <button
              type="button"
              key={idx}
              disabled={isPast}
              onClick={() => onSelect(cellDate)}
              className={`aspect-square rounded-lg text-xs font-mono flex items-center justify-center transition-colors ${
                isSelected
                  ? "bg-primary text-white font-semibold"
                  : isPast
                    ? "text-slate-300"
                    : isToday
                      ? "border border-dashed border-primary/40 text-primary"
                      : "text-slate-600 hover:bg-primary-light"
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}
