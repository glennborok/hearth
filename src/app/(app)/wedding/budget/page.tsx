"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { TopBar } from "@/components/layout/TopBar";
import { api } from "@/trpc/react";
import { formatCurrency } from "@/lib/utils";
import { Plus, Pencil, Trash2 } from "lucide-react";

export default function BudgetPage() {
  const [showForm, setShowForm] = useState(false);
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [planned, setPlanned] = useState("");
  const [actual, setActual] = useState("");

  const utils = api.useUtils();
  const { data: items = [], isLoading } = api.wedding.getBudgetItems.useQuery();
  const { data: overview } = api.wedding.getOverview.useQuery();

  const create = api.wedding.createBudgetItem.useMutation({
    onSuccess: () => {
      void utils.wedding.getBudgetItems.invalidate();
      void utils.wedding.getOverview.invalidate();
      setShowForm(false);
      setCategory("");
      setDescription("");
      setPlanned("");
      setActual("");
    },
  });

  const deleteItem = api.wedding.deleteBudgetItem.useMutation({
    onSuccess: () => {
      void utils.wedding.getBudgetItems.invalidate();
      void utils.wedding.getOverview.invalidate();
    },
  });

  const totalBudget = overview?.totalBudget ?? 100000;
  const totalPlanned = items.reduce((s, i) => s + i.plannedAmount, 0);
  const totalActual = items.reduce((s, i) => s + i.actualAmount, 0);
  const remaining = totalBudget - totalActual;

  return (
    <div className="flex-1 flex flex-col">
      <TopBar title="Budget" subtitle={`${formatCurrency(totalActual)} spent of ${formatCurrency(totalBudget)}`} />
      <main className="flex-1 p-6">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="max-w-3xl mx-auto space-y-6"
        >
          {/* Summary cards */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: "Total Budget", value: formatCurrency(totalBudget), muted: false },
              { label: "Planned", value: formatCurrency(totalPlanned), muted: false },
              { label: "Remaining", value: formatCurrency(remaining), muted: remaining < 0 },
            ].map(({ label, value, muted }) => (
              <div key={label} className="bg-white rounded-xl border border-zinc-200 shadow-sm p-5">
                <p className="text-xs text-zinc-500 mb-1">{label}</p>
                <p className={`text-xl font-semibold ${muted ? "text-red-500" : "text-zinc-900"}`}>
                  {value}
                </p>
              </div>
            ))}
          </div>

          {/* Overall progress */}
          <div className="bg-white rounded-xl border border-zinc-200 shadow-sm px-5 py-4">
            <div className="flex justify-between text-xs text-zinc-500 mb-2">
              <span>Budget used</span>
              <span>{Math.round((totalActual / totalBudget) * 100)}%</span>
            </div>
            <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  totalActual > totalBudget ? "bg-red-500" : "bg-zinc-900"
                }`}
                style={{ width: `${Math.min(100, (totalActual / totalBudget) * 100)}%` }}
              />
            </div>
          </div>

          {/* Add form */}
          {showForm && (
            <div className="bg-white rounded-xl border border-zinc-200 shadow-sm p-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="Category (e.g. Venue)"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="col-span-2 h-10 px-3 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                />
                <input
                  placeholder="Planned amount"
                  type="number"
                  value={planned}
                  onChange={(e) => setPlanned(e.target.value)}
                  className="h-10 px-3 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                />
                <input
                  placeholder="Actual amount"
                  type="number"
                  value={actual}
                  onChange={(e) => setActual(e.target.value)}
                  className="h-10 px-3 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() =>
                    create.mutate({
                      category,
                      plannedAmount: parseFloat(planned) || 0,
                      actualAmount: parseFloat(actual) || 0,
                      description: description || undefined,
                    })
                  }
                  disabled={!category || create.isPending}
                  className="flex-1 h-9 bg-zinc-900 text-white text-sm font-medium rounded-xl disabled:opacity-50"
                >
                  Add
                </button>
                <button
                  onClick={() => setShowForm(false)}
                  className="flex-1 h-9 border border-zinc-200 text-sm rounded-xl hover:bg-zinc-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Table */}
          <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100">
              <h2 className="text-sm font-semibold text-zinc-900">Line Items</h2>
              <button
                onClick={() => setShowForm(true)}
                className="flex items-center gap-1.5 text-xs font-medium text-zinc-900 hover:text-zinc-600 transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                Add item
              </button>
            </div>

            {isLoading ? (
              <div className="px-5 py-8 text-center text-sm text-zinc-400">Loading…</div>
            ) : items.length === 0 ? (
              <div className="px-5 py-12 text-center text-sm text-zinc-400">
                No budget items yet.
              </div>
            ) : (
              <div className="divide-y divide-zinc-100">
                {/* Header row */}
                <div className="grid grid-cols-[1fr_100px_100px_100px_40px] gap-3 px-5 py-2 text-xs font-medium text-zinc-400">
                  <span>Category</span>
                  <span className="text-right">Planned</span>
                  <span className="text-right">Actual</span>
                  <span className="text-right">Difference</span>
                  <span />
                </div>
                {items.map((item) => {
                  const diff = item.plannedAmount - item.actualAmount;
                  const pct = Math.min(100, Math.round((item.actualAmount / item.plannedAmount) * 100));
                  return (
                    <div key={item.id}>
                      <div className="grid grid-cols-[1fr_100px_100px_100px_40px] gap-3 items-center px-5 py-3.5 group">
                        <div>
                          <p className="text-sm font-medium text-zinc-900">{item.category}</p>
                          {item.description && (
                            <p className="text-xs text-zinc-400">{item.description}</p>
                          )}
                        </div>
                        <p className="text-sm text-zinc-700 text-right tabular-nums">
                          {formatCurrency(item.plannedAmount)}
                        </p>
                        <p className="text-sm text-zinc-900 font-medium text-right tabular-nums">
                          {formatCurrency(item.actualAmount)}
                        </p>
                        <p className={`text-sm text-right tabular-nums ${diff < 0 ? "text-red-500" : "text-emerald-600"}`}>
                          {diff >= 0 ? "+" : ""}
                          {formatCurrency(diff)}
                        </p>
                        <button
                          onClick={() => deleteItem.mutate({ id: item.id })}
                          className="opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-red-500 transition flex justify-end"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {/* Progress bar */}
                      <div className="px-5 pb-3">
                        <div className="h-1 bg-zinc-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${pct > 100 ? "bg-red-400" : "bg-zinc-300"}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
                {/* Total row */}
                <div className="grid grid-cols-[1fr_100px_100px_100px_40px] gap-3 items-center px-5 py-3.5 bg-zinc-50">
                  <span className="text-xs font-semibold text-zinc-600 uppercase tracking-wide">Total</span>
                  <span className="text-sm font-semibold text-zinc-900 text-right tabular-nums">
                    {formatCurrency(totalPlanned)}
                  </span>
                  <span className="text-sm font-semibold text-zinc-900 text-right tabular-nums">
                    {formatCurrency(totalActual)}
                  </span>
                  <span className={`text-sm font-semibold text-right tabular-nums ${totalPlanned - totalActual < 0 ? "text-red-500" : "text-emerald-600"}`}>
                    {formatCurrency(totalPlanned - totalActual)}
                  </span>
                  <span />
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </main>
    </div>
  );
}
