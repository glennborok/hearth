"use client";

import { motion } from "framer-motion";
import { TopBar } from "@/components/layout/TopBar";
import { api } from "@/trpc/react";
import { formatCurrency } from "@/lib/utils";
import { Plus, TrendingUp, TrendingDown, Building } from "lucide-react";
import Link from "next/link";

export default function FinancesPage() {
  const { data, isLoading } = api.finances.getNetWorth.useQuery();

  return (
    <div className="flex-1 flex flex-col">
      <TopBar title="Finances" subtitle="Account balances & net worth" />
      <main className="flex-1 p-6">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="max-w-3xl mx-auto space-y-6"
        >
          {/* Net worth hero */}
          <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-8">
            <p className="text-sm text-zinc-500 mb-1">Combined Net Worth</p>
            <p className="text-5xl font-semibold tracking-tight text-zinc-900">
              {isLoading ? "—" : formatCurrency(data?.netWorth ?? 0)}
            </p>
            <div className="flex items-center gap-6 mt-4">
              <div>
                <div className="flex items-center gap-1 mb-0.5">
                  <TrendingUp className="h-3 w-3 text-emerald-500" />
                  <span className="text-xs text-zinc-500">Assets</span>
                </div>
                <p className="text-sm font-medium text-zinc-900">
                  {isLoading ? "—" : formatCurrency(data?.assets ?? 0)}
                </p>
              </div>
              <div>
                <div className="flex items-center gap-1 mb-0.5">
                  <TrendingDown className="h-3 w-3 text-red-400" />
                  <span className="text-xs text-zinc-500">Liabilities</span>
                </div>
                <p className="text-sm font-medium text-zinc-900">
                  {isLoading ? "—" : formatCurrency(data?.liabilities ?? 0)}
                </p>
              </div>
            </div>
          </div>

          {/* Accounts */}
          <div className="bg-white rounded-xl border border-zinc-200 shadow-sm">
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100">
              <h2 className="text-sm font-semibold text-zinc-900">Connected Accounts</h2>
              <Link
                href="/finances/connect"
                className="flex items-center gap-1.5 text-xs font-medium text-zinc-900 hover:text-zinc-600 transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                Add account
              </Link>
            </div>

            <div className="divide-y divide-zinc-100">
              {isLoading ? (
                <div className="px-5 py-8 text-center text-sm text-zinc-400">Loading…</div>
              ) : data?.accounts.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <Building className="h-8 w-8 text-zinc-200 mx-auto mb-3" />
                  <p className="text-sm text-zinc-500 mb-4">No accounts connected yet.</p>
                  <Link
                    href="/finances/connect"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-900 hover:underline"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Connect an account
                  </Link>
                </div>
              ) : (
                data?.accounts.map((account) => (
                  <div key={account.id} className="flex items-center justify-between px-5 py-3.5">
                    <div>
                      <p className="text-sm font-medium text-zinc-900">{account.name}</p>
                      <p className="text-xs text-zinc-500 capitalize">
                        {account.type}
                        {account.mask ? ` ···${account.mask}` : ""}
                      </p>
                    </div>
                    <p className="text-sm font-medium text-zinc-900 tabular-nums">
                      {formatCurrency(account.currentBalance ?? 0)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Expenses link */}
          <Link href="/finances/expenses">
            <div className="bg-white rounded-xl border border-zinc-200 shadow-sm px-5 py-4 flex items-center justify-between hover:bg-zinc-50 transition-colors">
              <span className="text-sm font-medium text-zinc-900">View Transactions</span>
              <span className="text-xs text-zinc-400">→</span>
            </div>
          </Link>
        </motion.div>
      </main>
    </div>
  );
}
