"use client";

import Image from "next/image";
import { navItems } from "@/config/navigation";
import type { ScreenKey } from "@/config/screens";

export type { ScreenKey } from "@/config/screens";

interface SidebarProps {
  activeScreen: ScreenKey;
  onChange: (screen: ScreenKey) => void;
}

export function Sidebar({ activeScreen, onChange }: SidebarProps) {
  return (
    <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-slate-200 bg-white px-5 py-5 shadow-[8px_0_30px_rgba(15,23,42,0.06)] lg:block">
      <div className="relative h-36 w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-50 shadow-sm">
        <Image src="/logo.png" alt="Femergy logo" fill priority sizes="248px" className="object-cover" />
      </div>

      <div className="mt-6 h-px w-full neon-line" />

      <nav className="mt-6 space-y-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeScreen === item.key;

          return (
            <a
              key={item.key}
              href={item.key === "plant-selection" ? "/" : `/?screen=${item.key}`}
              onClick={(event) => {
                event.preventDefault();
                onChange(item.key);
              }}
              className={`flex w-full items-center gap-3 rounded-md px-3 py-3 text-left text-sm transition ${
                active
                  ? "bg-femergy-green/10 text-femergy-green shadow-sm"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </a>
          );
        })}
      </nav>
    </aside>
  );
}
