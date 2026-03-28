// src/components/DatePicker.tsx
import { useState, useRef, useEffect } from "react";
import { Calendar, ChevronRight } from "lucide-react";

interface DatePickerProps {
  value: string;           // format YYYY-MM-DD
  onChange: (date: string) => void;
  placeholder?: string;
}

const MOIS = [
  "Janvier","Février","Mars","Avril","Mai","Juin",
  "Juillet","Août","Septembre","Octobre","Novembre","Décembre"
];
const JOURS = ["Lun","Mar","Mer","Jeu","Ven","Sam","Dim"];

function toYMD(d: Date): string {
  return d.toISOString().split("T")[0];
}

function parseYMD(s: string): Date | null {
  if (!s) return null;
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function formatDisplay(s: string): string {
  const d = parseYMD(s);
  if (!d) return "";
  return d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "long" });
}

const DatePicker = ({ value, onChange, placeholder = "Date" }: DatePickerProps) => {
  const today       = new Date();
  today.setHours(0, 0, 0, 0);

  const [open, setOpen]         = useState(false);
  const [viewYear, setViewYear]  = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const ref = useRef<HTMLDivElement>(null);

  // Fermer en cliquant dehors
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Aller au mois suivant
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(v => v + 1); }
    else setViewMonth(m => m + 1);
  };

  // Aller au mois précédent (pas avant aujourd'hui)
  const prevMonth = () => {
    const isCurrentMonth = viewYear === today.getFullYear() && viewMonth === today.getMonth();
    if (isCurrentMonth) return;
    if (viewMonth === 0) { setViewMonth(11); setViewYear(v => v - 1); }
    else setViewMonth(m => m - 1);
  };

  // Construire la grille du calendrier
  const buildGrid = () => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    // Lundi = 0, ..., Dimanche = 6
    let startDow = firstDay.getDay() - 1;
    if (startDow < 0) startDow = 6;

    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (number | null)[] = [];

    for (let i = 0; i < startDow; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    // Compléter pour avoir des lignes complètes
    while (cells.length % 7 !== 0) cells.push(null);

    return cells;
  };

  const grid = buildGrid();
  const selectedDate = parseYMD(value);
  const isCurrentMonth = viewYear === today.getFullYear() && viewMonth === today.getMonth();

  const handleDayClick = (day: number) => {
    const clicked = new Date(viewYear, viewMonth, day);
    clicked.setHours(0, 0, 0, 0);
    if (clicked < today) return; // pas de date passée
    onChange(toYMD(clicked));
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative w-full">
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 bg-transparent outline-none text-left"
      >
        <Calendar className="w-5 h-5 text-muted-foreground shrink-0" />
        <span className={value ? "text-foreground text-sm font-medium" : "text-muted-foreground text-sm"}>
          {value ? formatDisplay(value) : placeholder}
        </span>
      </button>

      {/* Calendrier dropdown */}
      {open && (
        <div className="absolute top-full left-1/2 -translate-x-1/2 mt-3 z-50 bg-card border border-border rounded-2xl shadow-2xl p-5 w-80">
          {/* Header mois / navigation */}
          <div className="flex items-center justify-between mb-4">
            <button
              type="button"
              onClick={prevMonth}
              disabled={isCurrentMonth}
              className={`p-1.5 rounded-full transition-colors ${
                isCurrentMonth
                  ? "opacity-20 cursor-not-allowed"
                  : "hover:bg-secondary text-foreground"
              }`}
            >
              <ChevronRight className="w-4 h-4 rotate-180" />
            </button>

            <p className="font-black text-foreground text-base">
              {MOIS[viewMonth]} {viewYear !== today.getFullYear() ? viewYear : ""}
            </p>

            <button
              type="button"
              onClick={nextMonth}
              className="p-1.5 rounded-full hover:bg-secondary transition-colors text-foreground"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Noms des jours */}
          <div className="grid grid-cols-7 mb-2">
            {JOURS.map(j => (
              <div key={j} className="text-center text-[11px] font-bold text-muted-foreground py-1">
                {j}
              </div>
            ))}
          </div>

          {/* Grille des jours */}
          <div className="grid grid-cols-7 gap-y-1">
            {grid.map((day, i) => {
              if (!day) return <div key={i} />;

              const thisDate = new Date(viewYear, viewMonth, day);
              thisDate.setHours(0, 0, 0, 0);

              const isPast     = thisDate < today;
              const isToday    = toYMD(thisDate) === toYMD(today);
              const isSelected = selectedDate && toYMD(thisDate) === toYMD(selectedDate);

              return (
                <button
                  key={i}
                  type="button"
                  disabled={isPast}
                  onClick={() => handleDayClick(day)}
                  className={`
                    mx-auto w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold transition-all
                    ${isPast     ? "text-muted-foreground/30 cursor-not-allowed" : "hover:bg-primary/10 hover:text-primary cursor-pointer"}
                    ${isSelected ? "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground shadow-md" : ""}
                    ${isToday && !isSelected ? "border-2 border-primary text-primary" : ""}
                  `}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {/* Footer — aujourd'hui */}
          <div className="mt-4 pt-3 border-t border-border text-center">
            <button
              type="button"
              onClick={() => { onChange(toYMD(today)); setOpen(false); }}
              className="text-xs font-bold text-primary hover:underline"
            >
              Aujourd'hui
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DatePicker;