"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { TopBar } from "@/components/layout/TopBar";
import { api } from "@/trpc/react";
import { Plus, Trash2, Users } from "lucide-react";
import { cn } from "@/lib/utils";

type RsvpStatus = "pending" | "attending" | "declined" | "maybe";

const RSVP_COLORS: Record<RsvpStatus, string> = {
  attending: "bg-emerald-100 text-emerald-700",
  declined: "bg-red-100 text-red-700",
  pending: "bg-zinc-100 text-zinc-600",
  maybe: "bg-amber-100 text-amber-700",
};

export default function GuestsPage() {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", phone: "",
    side: "both" as "partner1" | "partner2" | "both",
    rsvpStatus: "pending" as RsvpStatus,
    plusOne: false, dietary: "", notes: "",
  });
  const [search, setSearch] = useState("");

  const utils = api.useUtils();
  const { data: guests = [], isLoading } = api.wedding.getGuests.useQuery();

  const create = api.wedding.createGuest.useMutation({
    onSuccess: () => {
      void utils.wedding.getGuests.invalidate();
      void utils.wedding.getOverview.invalidate();
      setShowForm(false);
      setForm({ firstName: "", lastName: "", email: "", phone: "", side: "both", rsvpStatus: "pending", plusOne: false, dietary: "", notes: "" });
    },
  });

  const updateGuest = api.wedding.updateGuest.useMutation({
    onSuccess: () => {
      void utils.wedding.getGuests.invalidate();
      void utils.wedding.getOverview.invalidate();
    },
  });

  const deleteGuest = api.wedding.deleteGuest.useMutation({
    onSuccess: () => {
      void utils.wedding.getGuests.invalidate();
      void utils.wedding.getOverview.invalidate();
    },
  });

  const filtered = guests.filter(
    (g) =>
      !search ||
      `${g.firstName} ${g.lastName}`.toLowerCase().includes(search.toLowerCase()) ||
      g.email?.toLowerCase().includes(search.toLowerCase())
  );

  const summary = {
    total: guests.length,
    attending: guests.filter((g) => g.rsvpStatus === "attending").length,
    declined: guests.filter((g) => g.rsvpStatus === "declined").length,
    pending: guests.filter((g) => g.rsvpStatus === "pending").length,
  };

  return (
    <div className="flex-1 flex flex-col">
      <TopBar title="Guests" subtitle={`${summary.total} guests · ${summary.attending} attending`} />
      <main className="flex-1 p-6">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="max-w-3xl mx-auto space-y-4"
        >
          {/* RSVP summary */}
          <div className="grid grid-cols-4 gap-3">
            {[
              { label: "Total", value: summary.total, color: "text-zinc-900" },
              { label: "Attending", value: summary.attending, color: "text-emerald-600" },
              { label: "Declined", value: summary.declined, color: "text-red-500" },
              { label: "Pending", value: summary.pending, color: "text-amber-600" },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-white rounded-xl border border-zinc-200 shadow-sm px-4 py-3">
                <p className="text-xs text-zinc-500 mb-1">{label}</p>
                <p className={`text-xl font-semibold ${color}`}>{value}</p>
              </div>
            ))}
          </div>

          {/* Search */}
          <input
            type="search"
            placeholder="Search guests…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border border-zinc-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
          />

          {/* Add form */}
          {showForm && (
            <div className="bg-white rounded-xl border border-zinc-200 shadow-sm p-5 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input placeholder="First name *" value={form.firstName}
                  onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))}
                  className="h-10 px-3 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
                <input placeholder="Last name *" value={form.lastName}
                  onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))}
                  className="h-10 px-3 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
                <input placeholder="Email" type="email" value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  className="h-10 px-3 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
                <select value={form.side} onChange={(e) => setForm((f) => ({ ...f, side: e.target.value as typeof form.side }))}
                  className="h-10 px-3 rounded-xl border border-zinc-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900">
                  <option value="both">Both sides</option>
                  <option value="partner1">Partner 1</option>
                  <option value="partner2">Partner 2</option>
                </select>
                <input placeholder="Dietary restrictions" value={form.dietary}
                  onChange={(e) => setForm((f) => ({ ...f, dietary: e.target.value }))}
                  className="h-10 px-3 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
                <label className="flex items-center gap-2 h-10 px-3 rounded-xl border border-zinc-200 text-sm cursor-pointer">
                  <input type="checkbox" checked={form.plusOne} onChange={(e) => setForm((f) => ({ ...f, plusOne: e.target.checked }))}
                    className="rounded" />
                  Plus one
                </label>
              </div>
              <div className="flex gap-2">
                <button onClick={() => create.mutate({
                  firstName: form.firstName, lastName: form.lastName,
                  email: form.email || undefined, side: form.side,
                  rsvpStatus: form.rsvpStatus, plusOne: form.plusOne,
                  dietary: form.dietary || undefined,
                })} disabled={!form.firstName || !form.lastName || create.isPending}
                  className="flex-1 h-9 bg-zinc-900 text-white text-sm font-medium rounded-xl disabled:opacity-50">Add guest</button>
                <button onClick={() => setShowForm(false)}
                  className="flex-1 h-9 border border-zinc-200 text-sm rounded-xl hover:bg-zinc-50">Cancel</button>
              </div>
            </div>
          )}

          <button onClick={() => setShowForm(true)}
            className="w-full flex items-center gap-2 px-4 py-3 bg-white rounded-xl border border-zinc-200 shadow-sm text-sm text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50 transition">
            <Plus className="h-4 w-4" />
            Add guest
          </button>

          {/* Guest list */}
          <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
            <div className="divide-y divide-zinc-100">
              {isLoading ? (
                <div className="px-5 py-8 text-center text-sm text-zinc-400">Loading…</div>
              ) : filtered.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <Users className="h-8 w-8 text-zinc-200 mx-auto mb-3" />
                  <p className="text-sm text-zinc-400">
                    {search ? "No guests match your search." : "No guests added yet."}
                  </p>
                </div>
              ) : (
                filtered.map((guest) => (
                  <div key={guest.id} className="flex items-center gap-3 px-5 py-3.5 group">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-zinc-900">
                        {guest.firstName} {guest.lastName}
                        {guest.plusOne && <span className="text-xs text-zinc-400 ml-1">+1</span>}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        {guest.email && (
                          <p className="text-xs text-zinc-400 truncate">{guest.email}</p>
                        )}
                        {guest.dietary && (
                          <p className="text-xs text-zinc-400">· {guest.dietary}</p>
                        )}
                      </div>
                    </div>

                    <select
                      value={guest.rsvpStatus}
                      onChange={(e) => updateGuest.mutate({ id: guest.id, rsvpStatus: e.target.value as RsvpStatus })}
                      className={cn(
                        "h-7 px-2 rounded-lg text-xs font-medium border-0 focus:outline-none focus:ring-2 focus:ring-zinc-900 cursor-pointer",
                        RSVP_COLORS[guest.rsvpStatus as RsvpStatus] ?? "bg-zinc-100 text-zinc-600"
                      )}
                    >
                      <option value="pending">Pending</option>
                      <option value="attending">Attending</option>
                      <option value="declined">Declined</option>
                      <option value="maybe">Maybe</option>
                    </select>

                    <button
                      onClick={() => deleteGuest.mutate({ id: guest.id })}
                      className="opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-red-500 transition"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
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
