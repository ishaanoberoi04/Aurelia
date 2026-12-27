import { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function toIso(year, monthIndex, day) {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export default function DatePickerCalendar({
  viewYear,
  viewMonth, // 0-indexed
  onPrevMonth,
  onNextMonth,
  bookedDates,
  checkIn,
  checkOut,
  onSelectDate,
  singleDateMode = false,
}) {
  const bookedSet = useMemo(() => new Set(bookedDates || []), [bookedDates]);
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const cells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
    const list = [];
    for (let i = 0; i < firstWeekday; i++) list.push(null);
    for (let d = 1; d <= totalDays; d++) {
      const iso = toIso(viewYear, viewMonth, d);
      const isPast = iso < todayIso;
      const isBooked = bookedSet.has(iso);
      const isStart = iso === checkIn;
      const isEnd = !singleDateMode && iso === checkOut;
      const inRange =
        !singleDateMode && checkIn && checkOut && iso > checkIn && iso < checkOut;
      list.push({ day: d, iso, isPast, isBooked, isStart, isEnd, inRange });
    }
    return list;
  }, [viewYear, viewMonth, bookedSet, todayIso, checkIn, checkOut, singleDateMode]);

  return (
    <div className="calendar-box">
      <div className="cal-header">
        <button type="button" className="cal-nav-btn" onClick={onPrevMonth} aria-label="Previous month">
          <ChevronLeft size={14} />
        </button>
        <div className="cal-month">
          {MONTH_NAMES[viewMonth]} {viewYear}
        </div>
        <button type="button" className="cal-nav-btn" onClick={onNextMonth} aria-label="Next month">
          <ChevronRight size={14} />
        </button>
      </div>

      <div className="cal-weekdays">
        {WEEKDAYS.map((w) => (
          <div key={w}>{w}</div>
        ))}
      </div>

      <div className="cal-days">
        {cells.map((cell, idx) => {
          if (!cell) return <div key={`empty-${idx}`} />;
          const classes = ['cal-day'];
          if (cell.isPast) classes.push('past');
          if (cell.isBooked && !cell.isPast) classes.push('booked');
          if (cell.inRange) classes.push('in-range');
          if (cell.isStart || cell.isEnd) classes.push('selected');

          return (
            <button
              key={cell.iso}
              type="button"
              className={classes.join(' ')}
              disabled={cell.isPast || cell.isBooked}
              onClick={() => onSelectDate(cell.iso)}
              title={
                cell.isBooked
                  ? 'Reserved'
                  : cell.isPast
                    ? 'Past date'
                    : `Select ${cell.iso}`
              }
            >
              {cell.day}
            </button>
          );
        })}
      </div>

      <div className="cal-legend">
        <span>
          <i className="cal-dot avail" /> Available
        </span>
        <span>
          <i className="cal-dot sel" /> Selected
        </span>
        <span>
          <i className="cal-dot unavail" /> Reserved
        </span>
      </div>
    </div>
  );
}
