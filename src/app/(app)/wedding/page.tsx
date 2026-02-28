"use client";

import { motion } from "framer-motion";
import { TopBar } from "@/components/layout/TopBar";
import { api } from "@/trpc/react";
import { formatCurrency, formatDate, getDaysUntil } from "@/lib/utils";
import { Heart, CheckSquare, DollarSign, Building2, Users } from "lucide-react";
import Link from "next/link";

const WEDDING_DATE = new Date("2026-05-24");

export default function WeddingPage() {
  const { data, isLoading } = api.wedding.getOverview.useQuery();

  const days = getDaysUntil(WEDDING_DATE);
  const budgetPercent = data
    ? Math.min(100, Math.round((data.totalSpent / data.totalBudget) * 100))
    : 0;
  const todoPercent = data
    ? Math.round((data.todoProgress.completed / Math.max(1, data.todoProgress.total)) * 100)
    : 0;

  return (
    <div className="flex-1 flex flex-col">
      <TopBar title="Wedding" subtitle={formatDate(WEDDING_DATE, { month: "long", day: "numeric", year: "numeric" })} />
      <main className="flex-1 p-6">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="max-w-3xl mx-auto space-y-6"
        >
          {/* Countdown */}
          <div className="bg-zinc-900 rounded-2xl p-8 text-white">
            <div className="flex items-center gap-2 mb-2">
              <Heart className="h-4 w-4 text-rose-400 fill-rose-400" />
              <span className="text-sm text-zinc-400">Countdown</span>
            </div>
            <div className="text-6xl font-semibold tracking-tight">{days}</div>
            <p className="text-zinc-400 text-sm mt-1">days to go</p>
          </div>

          {/* Quick links grid */}
          <div className="grid grid-cols-2 gap-4">
            {[
              {
                href: "/wedding/checklist",
                icon: CheckSquare,
                label: "Checklist",
                value: data
                  ? `${data.todoProgress.completed}/${data.todoProgress.total}`
                  : "—",
                sub: `${todoPercent}% complete`,
                progress: todoPercent,
              },
              {
                href: "/wedding/budget",
                icon: DollarSign,
                label: "Budget",
                value: data ? formatCurrency(data.totalSpent) : "—",
                sub: `of ${data ? formatCurrency(data.totalBudget) : "—"}`,
                progress: budgetPercent,
              },
              {
                href: "/wedding/vendors",
                icon: Building2,
                label: "Vendors",
                value: isLoading ? "—" : String(data?.vendorCount ?? 0),
                sub: "booked",
                progress: null,
              },
              {
                href: "/wedding/guests",
                icon: Users,
                label: "Guests",
                value: isLoading ? "—" : String(data?.rsvpSummary.total ?? 0),
                sub: `${data?.rsvpSummary.attending ?? 0} attending`,
                progress: null,
              },
            ].map(({ href, icon: Icon, label, value, sub, progress }) => (
              <Link key={href} href={href}>
                <div className="bg-white rounded-xl border border-zinc-200 p-5 shadow-sm hover:shadow-md transition-shadow h-full">
                  <div className="flex items-center gap-2 mb-3">
                    <Icon className="h-4 w-4 text-zinc-400" />
                    <span className="text-xs font-medium text-zinc-500">{label}</span>
                  </div>
                  <p className="text-2xl font-semibold text-zinc-900 mb-0.5">{value}</p>
                  <p className="text-xs text-zinc-400">{sub}</p>
                  {progress !== null && (
                    <div className="mt-3 h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-zinc-900 rounded-full transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </motion.div>
      </main>
    </div>
  );
}
