"use client";

import { Sparkles } from "lucide-react";
import { screenTitles, type ScreenKey } from "@/config/screens";
import type { Plant } from "@/lib/types";

interface HeaderProps {
  activeScreen: ScreenKey;
  selectedPlant: Plant;
}

export function Header({ activeScreen, selectedPlant }: HeaderProps) {
  return (
    <header className="no-print sticky top-0 z-20 -mx-4 border-b border-slate-200 bg-white/90 px-4 py-4 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex items-center gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium uppercase text-femergy-teal">
              <Sparkles className="h-3.5 w-3.5" />
              Femergy operasyon
            </div>
            <h1 className="mt-1 text-2xl font-semibold tracking-normal text-slate-950 md:text-3xl">
              {screenTitles[activeScreen]}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
            Seçili santral: <strong className="text-slate-950">{selectedPlant.name}</strong>
          </span>
        </div>
      </div>
    </header>
  );
}
