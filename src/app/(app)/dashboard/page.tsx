"use client";

import { motion } from "framer-motion";
import { TopBar } from "@/components/layout/TopBar";
import { api } from "@/trpc/react";
import { formatCurrency, getDaysUntil, formatDate } from "@/lib/utils";
import { Heart, DollarSign, Calendar, CheckSquare } from "lucide-react";
import Link from "next/link";

const WEDDING_DATE = new Date("2026-05-24");

export default function DashboardPage() {
  const { data: netWorth } = api.finances.getNetWorth.useQuery();
  const { data: wedding } = api.wedding.getOverview.useQuery();
  const { data: events } = api.calendar.getEvents.useQuery({
    start: new Date(),
    end: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  const daysUntilWedding = getDaysUntil(WEDDING_DATE);

  return (
    <div className="flex-1 flex flex-col">
      <TopBar title="Dashboard" subtitle="Good to see you" />
      <main className="flex-1 p-6">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="max-w-4xl mx-auto space-y-6"
        >
          {/* Hero — Wedding countdown */}
          <div className="bg-zinc-900 rounded-2xl p-8 text-white">
            <div className="flex items-center gap-2 mb-3">
              <Heart className="h-4 w-4 text-rose-400" />
              <span className="text-sm text-zinc-400">Until your wedding</span>
            </div>
            <div className="text-6xl font-semibold tracking-tight mb-1">
              {daysUntilWedding}
            </div>
            <p className="text-zinc-400 text-sm">
              days · {formatDate(WEDDING_DATE, { month: "long", day: "numeric", year: "numeric" })}
            </p>
          </div>

          {/* Stats grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link href="/finances" className="group">
              <div className="bg-white rounded-xl border border-zinc-200 p-5 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center gap-2 mb-3">
                  <DollarSign className="h-4 w-4 text-zinc-400" />
                  <span className="text-xs font-medium text-zinc-500">Net Worth</span>
                </div>
                <p className="text-2xl font-semibold text-zinc-900">
                  {netWorth ? formatCurrency(netWorth.netWorth) : "—"}
                </p>
              </div>
            </Link>

            <Link href="/wedding/budget" className="group">
              <div className="bg-white rounded-xl border border-zinc-200 p-5 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center gap-2 mb-3">
                  <Heart className="h-4 w-4 text-zinc-400" />
                  <span className="text-xs font-medium text-zinc-500">Wedding Budget</span>
                </div>
                <p className="text-2xl font-semibold text-zinc-900">
                  {wedding ? formatCurrency(wedding.totalSpent) : "—"}
                </p>
                <p className="text-xs text-zinc-400 mt-0.5">
                  of {wedding ? formatCurrency(wedding.totalBudget) : "—"}
                </p>
              </div>
            </Link>

            <Link href="/wedding/checklist" className="group">
              <div className="bg-white rounded-xl border border-zinc-200 p-5 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center gap-2 mb-3">
                  <CheckSquare className="h-4 w-4 text-zinc-400" />
                  <span className="text-xs font-medium text-zinc-500">Checklist</span>
                </div>
                <p className="text-2xl font-semibold text-zinc-900">
                  {wedding
                    ? `${wedding.todoProgress.completed}/${wedding.todoProgress.total}`
                    : "—"}
                </p>
                <p className="text-xs text-zinc-400 mt-0.5">tasks completed</p>
              </div>
            </Link>
          </div>

          {/* Upcoming events */}
          <div className="bg-white rounded-xl border border-zinc-200 shadow-sm">
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-zinc-400" />
                <h2 className="text-sm font-semibold text-zinc-900">This week</h2>
              </div>
              <Link
                href="/calendar"
                className="text-xs text-zinc-500 hover:text-zinc-900 transition-colors"
              >
                View all
              </Link>
            </div>
            <div className="divide-y divide-zinc-100">
              {events && events.length > 0 ? (
                events.slice(0, 5).map((event) => (
                  <div key={event.id} className="flex items-center gap-3 px-5 py-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-zinc-300 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm text-zinc-900 truncate">{event.title}</p>
                      <p className="text-xs text-zinc-500">
                        {formatDate(event.start, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="px-5 py-8 text-center text-sm text-zinc-400">
                  No upcoming events.{" "}
                  <Link href="/calendar/connect" className="text-zinc-900 font-medium hover:underline">
                    Connect a calendar
                  </Link>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
