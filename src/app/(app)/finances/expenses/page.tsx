"use client";

import { motion } from "framer-motion";
import { TopBar } from "@/components/layout/TopBar";
import { api } from "@/trpc/react";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function ExpensesPage() {
  const { data, isLoading } = api.finances.getTransactions.useQuery({ limit: 50 });

  return (
    <div className="flex-1 flex flex-col">
      <TopBar title="Transactions" subtitle="Recent activity" />
      <main className="flex-1 p-6">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="max-w-2xl mx-auto"
        >
          <div className="bg-white rounded-xl border border-zinc-200 shadow-sm">
            <div className="divide-y divide-zinc-100">
              {isLoading ? (
                <div className="px-5 py-8 text-center text-sm text-zinc-400">Loading…</div>
              ) : !data?.transactions.length ? (
                <div className="px-5 py-12 text-center text-sm text-zinc-400">
                  No transactions yet. Connect a bank account to get started.
                </div>
              ) : (
                data.transactions.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between px-5 py-3.5">
                    <div className="min-w-0 mr-4">
                      <p className="text-sm font-medium text-zinc-900 truncate">
                        {tx.merchantName ?? tx.name}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {formatDate(tx.date, { month: "short", day: "numeric" })}
                        {tx.category[0] ? ` · ${tx.category[0]}` : ""}
                      </p>
                    </div>
                    <p className={`text-sm font-medium tabular-nums shrink-0 ${tx.amount > 0 ? "text-zinc-900" : "text-emerald-600"}`}>
                      {tx.amount > 0 ? "−" : "+"}
                      {formatCurrency(Math.abs(tx.amount))}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
