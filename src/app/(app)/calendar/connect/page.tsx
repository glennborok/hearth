"use client";

import { Suspense } from "react";
import { motion } from "framer-motion";
import { TopBar } from "@/components/layout/TopBar";
import { api } from "@/trpc/react";
import { useSearchParams } from "next/navigation";
import { CheckCircle } from "lucide-react";

function ConnectCalendarContent() {
  const searchParams = useSearchParams();
  const connected = searchParams.get("connected");

  const { data: authUrl } = api.calendar.getGoogleAuthUrl.useQuery();
  const { data: providers } = api.calendar.getConnectedProviders.useQuery();

  const googleConnected = providers?.some((p) => p.provider === "google");

  const syncGoogle = api.calendar.syncGoogle.useMutation();

  return (
    <div className="max-w-sm mx-auto space-y-4">
      {connected === "google" && (
        <div className="flex items-center gap-2.5 p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
          <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
          <p className="text-sm text-emerald-700">Google Calendar connected!</p>
        </div>
      )}

      {/* Google Calendar */}
      <div className="bg-white rounded-xl border border-zinc-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900">Google Calendar</h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              {googleConnected ? "Connected" : "Not connected"}
            </p>
          </div>
          {googleConnected && (
            <div className="w-2 h-2 rounded-full bg-emerald-500" />
          )}
        </div>

        {googleConnected ? (
          <button
            onClick={() => syncGoogle.mutate()}
            disabled={syncGoogle.isPending}
            className="w-full h-10 border border-zinc-200 text-zinc-900 text-sm font-medium rounded-xl hover:bg-zinc-50 disabled:opacity-50 transition"
          >
            {syncGoogle.isPending
              ? "Syncing…"
              : syncGoogle.isSuccess
              ? `Synced ${syncGoogle.data?.synced} events`
              : "Sync now"}
          </button>
        ) : (
          <a
            href={authUrl?.url ?? "#"}
            className="flex items-center justify-center w-full h-10 bg-zinc-900 text-white text-sm font-medium rounded-xl hover:bg-zinc-800 transition"
          >
            Connect Google Calendar
          </a>
        )}
      </div>

      {/* Outlook — coming soon */}
      <div className="bg-white rounded-xl border border-zinc-200 shadow-sm p-6 opacity-50">
        <h3 className="text-sm font-semibold text-zinc-900 mb-1">Outlook Calendar</h3>
        <p className="text-xs text-zinc-500">Coming soon</p>
      </div>
    </div>
  );
}

export default function ConnectCalendarPage() {
  return (
    <div className="flex-1 flex flex-col">
      <TopBar title="Connect Calendar" subtitle="Sync your calendars" />
      <main className="flex-1 p-6">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          <Suspense fallback={<div className="max-w-sm mx-auto animate-pulse space-y-4">
            <div className="h-24 bg-zinc-100 rounded-xl" />
            <div className="h-24 bg-zinc-100 rounded-xl" />
          </div>}>
            <ConnectCalendarContent />
          </Suspense>
        </motion.div>
      </main>
    </div>
  );
}
