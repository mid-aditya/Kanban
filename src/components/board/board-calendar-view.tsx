"use client";
import { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PRIORITY_META } from "@/lib/priority";
import type { CardPriority } from "@/lib/templates";

const DAY_NAMES = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function BoardCalendarView({
  lists,
  onCardClick,
}: {
  lists: any[];
  onCardClick: (card: any) => void;
}) {
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const allCards = useMemo(
    () =>
      lists.flatMap((l: any) =>
        l.cards.map((c: any) => ({ ...c, _listTitle: l.title }))
      ),
    [lists]
  );

  const { byDate, undated } = useMemo(() => {
    const map = new Map<string, any[]>();
    const noDate: any[] = [];
    for (const c of allCards) {
      if (!c.dueDate) {
        noDate.push(c);
        continue;
      }
      const key = dateKey(new Date(c.dueDate));
      const arr = map.get(key) ?? [];
      arr.push(c);
      map.set(key, arr);
    }
    return { byDate: map, undated: noDate };
  }, [allCards]);

  const calendarDays = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstDay = new Date(year, month, 1);
    const startWeekday = (firstDay.getDay() + 6) % 7; // Monday = 0
    const start = new Date(year, month, 1 - startWeekday);
    const days: Date[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      days.push(d);
    }
    return days;
  }, [cursor]);

  const todayKey = dateKey(new Date());
  const monthLabel = cursor.toLocaleDateString("id-ID", { month: "long", year: "numeric" });

  return (
    <div className="p-3 sm:p-5 grid lg:grid-cols-[1fr_280px] gap-4 items-start">
      <div className="rounded-xl border border-border-subtle bg-surface overflow-hidden shadow-sm">
        <div className="px-4 py-3 border-b border-border-subtle flex flex-wrap items-center justify-between gap-2 bg-recessed/50">
          <div className="flex items-center gap-2">
            <CalendarIcon className="h-4 w-4 text-ink-muted" aria-hidden="true" />
            <h2 className="font-semibold text-base text-ink capitalize">{monthLabel}</h2>
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              aria-label="Bulan sebelumnya"
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const now = new Date();
                setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
              }}
            >
              Hari ini
            </Button>
            <Button
              variant="outline"
              size="sm"
              aria-label="Bulan berikutnya"
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto studio-scrollbar">
          <div className="min-w-[640px]">
            <div className="grid grid-cols-7 border-b border-border-subtle bg-recessed/30">
              {DAY_NAMES.map((d) => (
                <div
                  key={d}
                  className="py-2 px-2.5 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted"
                >
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 divide-x divide-y divide-border-subtle">
              {calendarDays.map((day) => {
                const key = dateKey(day);
                const isCurrentMonth = day.getMonth() === cursor.getMonth();
                const isToday = key === todayKey;
                const dayCards = byDate.get(key) ?? [];

                return (
                  <div
                    key={key}
                    className={`min-h-[106px] p-2 flex flex-col gap-1.5 ${
                      isCurrentMonth ? "bg-surface" : "bg-recessed/35"
                    }`}
                  >
                    <span
                      className={`self-end font-mono text-xs tabular-nums h-6 w-6 grid place-items-center rounded-md ${
                        isToday
                          ? "bg-terracotta text-terracotta-ink font-semibold"
                          : isCurrentMonth
                          ? "text-ink"
                          : "text-ink-muted"
                      }`}
                    >
                      {day.getDate()}
                    </span>
                    <div className="space-y-1">
                      {dayCards.map((card: any) => {
                        const prio = (card.priority || "none") as CardPriority;
                        return (
                          <button
                            key={card.id}
                            type="button"
                            onClick={() => onCardClick(card)}
                            className={`w-full text-left px-2 py-1 rounded text-[11px] leading-4 border transition-colors truncate ${
                              card.isCompleted
                                ? "bg-olive/15 border-olive/40 text-ink line-through"
                                : "bg-canvas border-border-subtle text-ink hover:border-terracotta"
                            }`}
                            title={`${card.title} (${card._listTitle})`}
                          >
                            {prio !== "none" && (
                              <span className="font-mono text-[10px] mr-1 text-terracotta">
                                [{PRIORITY_META[prio].short}]
                              </span>
                            )}
                            {card.title}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Undated cards rail */}
      <aside className="rounded-xl border border-border-subtle bg-surface p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-ink">Tanpa tenggat</h3>
          <span className="font-mono text-xs tabular-nums px-2 py-0.5 rounded bg-recessed text-ink-muted">
            {undated.length}
          </span>
        </div>
        {undated.length === 0 ? (
          <p className="text-xs text-ink-muted">
            Semua kartu yang tampil sudah memiliki tanggal jatuh tempo.
          </p>
        ) : (
          <div className="space-y-2 max-h-[520px] overflow-y-auto studio-scrollbar pr-1">
            {undated.map((card: any) => (
              <button
                key={card.id}
                type="button"
                onClick={() => onCardClick(card)}
                className="w-full text-left rounded-lg border border-border-subtle bg-canvas hover:border-terracotta p-2.5 space-y-1 transition-colors"
              >
                <p className="text-xs font-medium text-ink line-clamp-2">{card.title}</p>
                <p className="font-mono text-[10px] text-ink-muted">{card._listTitle}</p>
              </button>
            ))}
          </div>
        )}
      </aside>
    </div>
  );
}
