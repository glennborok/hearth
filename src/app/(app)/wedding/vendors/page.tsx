"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { TopBar } from "@/components/layout/TopBar";
import { api } from "@/trpc/react";
import { formatCurrency } from "@/lib/utils";
import { Plus, CheckCircle2, Circle, ExternalLink, Trash2 } from "lucide-react";

const VENDOR_CATEGORIES = [
  "Venue", "Catering", "Photography", "Videography", "Flowers",
  "Music/DJ", "Hair & Makeup", "Cake", "Officiant", "Transportation",
  "Invitations", "Rentals", "Decor", "Other"
];

export default function VendorsPage() {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: "", category: "Other", contactName: "", email: "", phone: "",
    website: "", totalAmount: "", notes: "",
  });

  const utils = api.useUtils();
  const { data: vendors = [], isLoading } = api.wedding.getVendors.useQuery();

  const create = api.wedding.createVendor.useMutation({
    onSuccess: () => {
      void utils.wedding.getVendors.invalidate();
      setShowForm(false);
      setForm({ name: "", category: "Other", contactName: "", email: "", phone: "", website: "", totalAmount: "", notes: "" });
    },
  });

  const update = api.wedding.updateVendor.useMutation({
    onSuccess: () => void utils.wedding.getVendors.invalidate(),
  });

  const deleteVendor = api.wedding.deleteVendor.useMutation({
    onSuccess: () => void utils.wedding.getVendors.invalidate(),
  });

  const grouped = vendors.reduce<Record<string, typeof vendors>>((acc, v) => {
    if (!acc[v.category]) acc[v.category] = [];
    acc[v.category]!.push(v);
    return acc;
  }, {});

  return (
    <div className="flex-1 flex flex-col">
      <TopBar title="Vendors" subtitle={`${vendors.length} vendor${vendors.length !== 1 ? "s" : ""}`} />
      <main className="flex-1 p-6">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="max-w-3xl mx-auto space-y-4"
        >
          {/* Add form */}
          {showForm && (
            <div className="bg-white rounded-xl border border-zinc-200 shadow-sm p-5 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input placeholder="Business name *" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="h-10 px-3 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
                <select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  className="h-10 px-3 rounded-xl border border-zinc-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900">
                  {VENDOR_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input placeholder="Contact name" value={form.contactName} onChange={(e) => setForm((f) => ({ ...f, contactName: e.target.value }))}
                  className="h-10 px-3 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
                <input placeholder="Email" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  className="h-10 px-3 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
                <input placeholder="Phone" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  className="h-10 px-3 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
                <input placeholder="Total cost" type="number" value={form.totalAmount} onChange={(e) => setForm((f) => ({ ...f, totalAmount: e.target.value }))}
                  className="h-10 px-3 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
              </div>
              <div className="flex gap-2">
                <button onClick={() => create.mutate({
                  name: form.name, category: form.category,
                  contactName: form.contactName || undefined,
                  email: form.email || undefined,
                  phone: form.phone || undefined,
                  totalAmount: form.totalAmount ? parseFloat(form.totalAmount) : undefined,
                })} disabled={!form.name || create.isPending}
                  className="flex-1 h-9 bg-zinc-900 text-white text-sm font-medium rounded-xl disabled:opacity-50">Add vendor</button>
                <button onClick={() => setShowForm(false)}
                  className="flex-1 h-9 border border-zinc-200 text-sm rounded-xl hover:bg-zinc-50">Cancel</button>
              </div>
            </div>
          )}

          <button onClick={() => setShowForm(true)}
            className="w-full flex items-center gap-2 px-4 py-3 bg-white rounded-xl border border-zinc-200 shadow-sm text-sm text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50 transition">
            <Plus className="h-4 w-4" />
            Add vendor
          </button>

          {isLoading ? (
            <div className="text-center py-8 text-sm text-zinc-400">Loading…</div>
          ) : vendors.length === 0 ? (
            <div className="text-center py-12 text-sm text-zinc-400">No vendors added yet.</div>
          ) : (
            Object.entries(grouped).map(([cat, items]) => (
              <div key={cat} className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
                <div className="px-5 py-3 border-b border-zinc-100">
                  <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wide">{cat}</h3>
                </div>
                <div className="divide-y divide-zinc-50">
                  {items.map((v) => (
                    <div key={v.id} className="px-5 py-4 group">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium text-zinc-900">{v.name}</p>
                            {v.contractSigned && (
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                            )}
                          </div>
                          {v.contactName && (
                            <p className="text-xs text-zinc-500 mt-0.5">{v.contactName}</p>
                          )}
                          <div className="flex items-center gap-3 mt-1">
                            {v.email && (
                              <a href={`mailto:${v.email}`} className="text-xs text-zinc-400 hover:text-zinc-900 transition">{v.email}</a>
                            )}
                            {v.phone && (
                              <span className="text-xs text-zinc-400">{v.phone}</span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {v.totalAmount && (
                            <span className="text-sm font-medium text-zinc-900 tabular-nums">
                              {formatCurrency(v.totalAmount)}
                            </span>
                          )}
                          <button
                            onClick={() => update.mutate({ id: v.id, contractSigned: !v.contractSigned })}
                            className="text-zinc-400 hover:text-zinc-700 transition"
                            title="Toggle contract signed"
                          >
                            {v.contractSigned ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <Circle className="h-4 w-4 text-zinc-400" />}
                          </button>
                          <button
                            onClick={() => deleteVendor.mutate({ id: v.id })}
                            className="opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-red-500 transition"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </motion.div>
      </main>
    </div>
  );
}
