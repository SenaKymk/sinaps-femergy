export const screenKeys = [
  "dashboard",
  "plant-selection",
  "new-site",
  "digital-twin",
  "scenarios",
  "ai",
  "profit",
  "reports",
  "profile"
] as const;

export type ScreenKey = (typeof screenKeys)[number];

export const allowedScreens = new Set<ScreenKey>(screenKeys);

export const screenTitles: Record<ScreenKey, string> = {
  dashboard: "Dashboard",
  "plant-selection": "Santral Seçimi",
  "new-site": "Yeni Alan İncele",
  "digital-twin": "Dijital İkiz Simülasyonu",
  scenarios: "Senaryo Simülasyonu",
  ai: "AI Önerileri",
  profit: "Kazanç Analizi",
  reports: "Raporlar",
  profile: "Profil"
};

export const mobileScreens: { key: ScreenKey; label: string }[] = [
  { key: "plant-selection", label: "Santral Seçimi" },
  { key: "dashboard", label: "Dashboard" },
  { key: "digital-twin", label: "Dijital İkiz" },
  { key: "scenarios", label: "Senaryo Simülasyonu" },
  { key: "ai", label: "AI Önerileri" },
  { key: "profit", label: "Kazanç Analizi" },
  { key: "reports", label: "Raporlar" },
  { key: "profile", label: "Profil" }
];
