"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { TopBar } from "@/components/layout/TopBar";
import { api } from "@/trpc/react";
import { formatDate } from "@/lib/utils";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import {
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  format,
  isSameDay,
  isSameMonth,
  addMonths,
  subMonths,
  startOfWeek,
  endOfWeek,
} from "date-fns";

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calStart = startOfWeek(monthStart);
  const calEnd = endOfWeek(monthEnd);
  const days = eachDayOfInterval({ start: calStart, end: calEnd });

  const { data: events = [], isLoading } = api.calendar.getEvents.useQuery({
    start: calStart,
    end: calEnd,
  });

  function eventsForDay(day: Date) {
    return events.filter((e) => isSameDay(new Date(e.start), day));
  }

  return (
    <div className="flex-1 flex flex-col">
      <TopBar title="Calendar" subtitle="Shared schedule" />
      <main className="flex-1 p-6">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="max-w-3xl mx-auto space-y-4"
        >
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentDate(subMonths(currentDate, 1))}
                className="p-1.5 rounded-lg hover:bg-zinc-100 transition-colors"
              >
                <ChevronLeft className="h-4 w-4 text-zinc-600" />
              </button>
              <h2 className="text-base font-semibold text-zinc-900 min-w-[140px] text-center">
                {format(currentDate, "MMMM yyyy")}
              </h2>
              <button
                onClick={() => setCurrentDate(addMonths(currentDate, 1))}
                className="p-1.5 rounded-lg hover:bg-zinc-100 transition-colors"
              >
                <ChevronRight className="h-4 w-4 text-zinc-600" />
              </button>
            </div>
            <Link
              href="/calendar/connect"
              className="flex items-center gap-1.5 text-sm font-medium text-zinc-900 hover:text-zinc-600 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Connect calendar
            </Link>
          </div>

          {/* Calendar grid */}
          <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
            {/* Day labels */}
            <div className="grid grid-cols-7 border-b border-zinc-100">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div
                  key={d}
                  className="py-2 text-center text-xs font-medium text-zinc-400"
                >
                  {d}
                </div>
              ))}
            </div>

            {/* Days */}
            <div className="grid grid-cols-7">
              {days.map((day) => {
                const dayEvents = eventsForDay(day);
                const isToday = isSameDay(day, new Date());
                const isCurrentMonth = isSameMonth(day, currentDate);

                return (
                  <div
                    key={day.toISOString()}
                    className="min-h-[80px] p-1.5 border-b border-r border-zinc-50 last:border-r-0"
                  >
                    <div
                      className={`w-6 h-6 flex items-center justify-center rounded-full text-xs font-medium mb-1 ${
                        isToday
                          ? "bg-zinc-900 text-white"
                          : isCurrentMonth
                          ? "text-zinc-900"
                          : "text-zinc-300"
                      }`}
                    >
                      {format(day, "d")}
                    </div>
                    <div className="space-y-0.5">
                      {dayEvents.slice(0, 2).map((event) => (
                        <div
                          key={event.id}
                          className="text-[10px] px-1 py-0.5 rounded bg-zinc-100 text-zinc-700 truncate"
                          title={event.title}
                        >
                          {event.title}
                        </div>
                      ))}
                      {dayEvents.length > 2 && (
                        <div className="text-[10px] text-zinc-400 px-1">
                          +{dayEvents.length - 2} more
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {isLoading && (
            <p className="text-center text-sm text-zinc-400">Loading events…</p>
          )}

          {events.length === 0 && !isLoading && (
            <div className="text-center py-4">
              <p className="text-sm text-zinc-400">
                No events this month.{" "}
                <Link href="/calendar/connect" className="text-zinc-900 font-medium hover:underline">
                  Connect Google Calendar
                </Link>
              </p>
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
