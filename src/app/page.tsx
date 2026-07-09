import { FemergyApp } from "@/components/FemergyApp";
import { allowedScreens, type ScreenKey } from "@/config/screens";

type SearchParams = Record<string, string | string[] | undefined>;

function getInitialScreen(searchParams: SearchParams): ScreenKey {
  const rawScreen = searchParams.screen;
  const screen = Array.isArray(rawScreen) ? rawScreen[0] : rawScreen;

  if (screen && allowedScreens.has(screen as ScreenKey)) {
    return screen as ScreenKey;
  }

  return "plant-selection";
}

export default async function Home({
  searchParams
}: {
  searchParams?: Promise<SearchParams>;
}) {
  const resolvedSearchParams = searchParams ? await searchParams : {};

  return <FemergyApp initialScreen={getInitialScreen(resolvedSearchParams)} />;
}
