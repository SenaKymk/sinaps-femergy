import {
  BarChart3,
  Bot,
  FileText,
  LineChart,
  Map,
  PanelsTopLeft,
  UserRound,
  Zap
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ScreenKey } from "@/config/screens";

export interface NavItem {
  key: ScreenKey;
  label: string;
  icon: LucideIcon;
}

export const navItems: NavItem[] = [
  { key: "plant-selection", label: "Santral Seçimi", icon: Map },
  { key: "dashboard", label: "Dashboard", icon: PanelsTopLeft },
  { key: "digital-twin", label: "Dijital İkiz", icon: Zap },
  { key: "scenarios", label: "Senaryo Simülasyonu", icon: LineChart },
  { key: "ai", label: "AI Önerileri", icon: Bot },
  { key: "profit", label: "Kazanç Analizi", icon: BarChart3 },
  { key: "reports", label: "Raporlar", icon: FileText },
  { key: "profile", label: "Profil", icon: UserRound }
];
