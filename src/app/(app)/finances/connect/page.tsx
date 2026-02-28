"use client";

import { useState, useCallback } from "react";
import { motion } from "framer-motion";
import { TopBar } from "@/components/layout/TopBar";
import { api } from "@/trpc/react";
import { Building, Shield } from "lucide-react";
import { usePlaidLink } from "react-plaid-link";

function PlaidLinkButton({ linkToken, onSuccess }: {
  linkToken: string;
  onSuccess: (publicToken: string, metadata: { institution?: { name?: string; institution_id?: string } }) => void;
}) {
  const { open, ready } = usePlaidLink({
    token: linkToken,
    onSuccess: (publicToken, metadata) => {
      onSuccess(publicToken, metadata as { institution?: { name?: string; institution_id?: string } });
    },
  });

  return (
    <button
      onClick={() => open()}
      disabled={!ready}
      className="w-full h-11 bg-zinc-900 text-white text-sm font-medium rounded-xl hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition"
    >
      {ready ? "Connect with Plaid" : "Loading…"}
    </button>
  );
}

export default function ConnectFinancesPage() {
  const [success, setSuccess] = useState(false);
  const [linkToken, setLinkToken] = useState<string | null>(null);

  const createToken = api.finances.createLinkToken.useMutation({
    onSuccess: (data) => setLinkToken(data.linkToken),
  });

  const exchangeToken = api.finances.exchangeToken.useMutation({
    onSuccess: () => setSuccess(true),
  });

  const handleSuccess = useCallback(
    (publicToken: string, metadata: { institution?: { name?: string; institution_id?: string } }) => {
      exchangeToken.mutate({
        publicToken,
        institutionName: metadata.institution?.name,
        institutionId: metadata.institution?.institution_id,
      });
    },
    [exchangeToken]
  );

  return (
    <div className="flex-1 flex flex-col">
      <TopBar title="Connect Account" subtitle="Link your bank accounts" />
      <main className="flex-1 p-6">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="max-w-sm mx-auto"
        >
          {success ? (
            <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-8 text-center">
              <div className="w-12 h-12 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <Building className="h-5 w-5 text-emerald-600" />
              </div>
              <h2 className="text-base font-semibold text-zinc-900 mb-1">Account connected!</h2>
              <p className="text-sm text-zinc-500">Your accounts have been linked successfully.</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-8 space-y-6">
              <div>
                <div className="w-12 h-12 bg-zinc-50 rounded-xl border border-zinc-200 flex items-center justify-center mb-4">
                  <Building className="h-5 w-5 text-zinc-700" />
                </div>
                <h2 className="text-base font-semibold text-zinc-900 mb-1">
                  Connect a bank account
                </h2>
                <p className="text-sm text-zinc-500">
                  Securely link your accounts via Plaid to track balances and transactions.
                </p>
              </div>

              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-zinc-50 border border-zinc-100">
                <Shield className="h-4 w-4 text-zinc-500 mt-0.5 shrink-0" />
                <p className="text-xs text-zinc-500">
                  We use Plaid to securely connect your accounts. Your credentials are never stored.
                </p>
              </div>

              {linkToken ? (
                <PlaidLinkButton linkToken={linkToken} onSuccess={handleSuccess} />
              ) : (
                <button
                  onClick={() => createToken.mutate()}
                  disabled={createToken.isPending}
                  className="w-full h-11 bg-zinc-900 text-white text-sm font-medium rounded-xl hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  {createToken.isPending ? "Preparing…" : "Get started"}
                </button>
              )}
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
