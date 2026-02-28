"use client";

import { useSession } from "next-auth/react";
import { generateInitials } from "@/lib/utils";

interface TopBarProps {
  title: string;
  subtitle?: string;
}

export function TopBar({ title, subtitle }: TopBarProps) {
  const { data: session } = useSession();

  return (
    <header className="h-16 flex items-center justify-between px-6 border-b border-zinc-200 bg-white">
      <div>
        <h1 className="text-base font-semibold text-zinc-900">{title}</h1>
        {subtitle && <p className="text-xs text-zinc-500">{subtitle}</p>}
      </div>

      {session?.user && (
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-50 border border-zinc-200">
            <div className="w-5 h-5 rounded-full bg-zinc-200 flex items-center justify-center text-[10px] font-medium text-zinc-700">
              {session.user.name
                ? generateInitials(session.user.name)
                : session.user.email?.[0]?.toUpperCase()}
            </div>
            <span className="text-xs font-medium text-zinc-700">
              {session.user.name?.split(" ")[0] ?? "You"}
            </span>
          </div>
        </div>
      )}
    </header>
  );
}
