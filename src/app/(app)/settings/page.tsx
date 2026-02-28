"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { TopBar } from "@/components/layout/TopBar";
import { api } from "@/trpc/react";
import { useSession } from "next-auth/react";
import { Link2 } from "lucide-react";

export default function SettingsPage() {
  const { data: session } = useSession();
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteUrl, setInviteUrl] = useState("");

  const { data: household } = api.household.get.useQuery();

  const invite = api.household.invite.useMutation({
    onSuccess: (data) => {
      const url = `${window.location.origin}/invite/${data.token}`;
      setInviteUrl(url);
    },
  });

  return (
    <div className="flex-1 flex flex-col">
      <TopBar title="Settings" />
      <main className="flex-1 p-6">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="max-w-lg mx-auto space-y-6"
        >
          {/* Household info */}
          <div className="bg-white rounded-xl border border-zinc-200 shadow-sm p-6">
            <h2 className="text-sm font-semibold text-zinc-900 mb-4">Household</h2>
            <p className="text-sm text-zinc-600 mb-2">
              <span className="font-medium">Name:</span> {household?.name ?? "—"}
            </p>
            <p className="text-sm text-zinc-600">
              <span className="font-medium">Members:</span>{" "}
              {household?.members.map((m) => m.name ?? m.email).join(", ")}
            </p>
          </div>

          {/* Invite partner */}
          <div className="bg-white rounded-xl border border-zinc-200 shadow-sm p-6">
            <h2 className="text-sm font-semibold text-zinc-900 mb-1">Invite your partner</h2>
            <p className="text-sm text-zinc-500 mb-4">
              Send an invite link for your partner to join this household.
            </p>

            <div className="flex gap-2">
              <input
                type="email"
                placeholder="partner@example.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className="flex-1 h-10 px-3 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
              <button
                onClick={() => invite.mutate({ email: inviteEmail })}
                disabled={!inviteEmail || invite.isPending}
                className="h-10 px-4 bg-zinc-900 text-white text-sm font-medium rounded-xl disabled:opacity-50 transition"
              >
                {invite.isPending ? "Sending…" : "Invite"}
              </button>
            </div>

            {inviteUrl && (
              <div className="mt-3 flex items-center gap-2 p-3 bg-zinc-50 rounded-xl border border-zinc-200">
                <Link2 className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
                <p className="text-xs text-zinc-600 truncate">{inviteUrl}</p>
                <button
                  onClick={() => navigator.clipboard.writeText(inviteUrl)}
                  className="shrink-0 text-xs font-medium text-zinc-900 hover:underline"
                >
                  Copy
                </button>
              </div>
            )}
          </div>

          {/* Account */}
          <div className="bg-white rounded-xl border border-zinc-200 shadow-sm p-6">
            <h2 className="text-sm font-semibold text-zinc-900 mb-4">Account</h2>
            <p className="text-sm text-zinc-600 mb-1">
              <span className="font-medium">Name:</span> {session?.user?.name ?? "—"}
            </p>
            <p className="text-sm text-zinc-600">
              <span className="font-medium">Email:</span> {session?.user?.email ?? "—"}
            </p>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
