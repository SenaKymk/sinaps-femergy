import { BatteryCharging, MapPin, Sun, Waves, Wind } from "lucide-react";
import { DynamicTurkeyMap } from "@/components/map/DynamicTurkeyMap";
import { MetricCard } from "@/components/MetricCard";
import { enerjisaPlants } from "@/data/enerjisaPlants";
import type { ScreenKey } from "@/config/screens";
import type { Plant } from "@/lib/types";

interface PlantSelectionScreenProps {
  selectedPlant: Plant;
  onChangeScreen: (screen: ScreenKey) => void;
  onSelectPlant: (plant: Plant, openDashboard?: boolean) => void;
}

export function PlantSelectionScreen({ selectedPlant, onChangeScreen, onSelectPlant }: PlantSelectionScreenProps) {
  return (
    <div className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
      <section className="panel rounded-lg p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="text-xl font-semibold text-white">Enerjisa Üretim santralleri</h2>
          <button
            type="button"
            onClick={() => {
              onChangeScreen("new-site");
            }}
            className="inline-flex items-center gap-2 rounded-md bg-femergy-green px-4 py-2.5 text-sm font-semibold text-[#06110f]"
          >
            <MapPin className="h-4 w-4" />
            Yeni Alan İncele
          </button>
        </div>
        <DynamicTurkeyMap selectedPlant={selectedPlant} onSelectPlant={(plant) => onSelectPlant(plant, true)} />
      </section>

      <aside className="space-y-4">
        <section className="panel rounded-lg p-5">
          <p className="text-xs uppercase text-femergy-teal">Seçilen santral</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">{selectedPlant.name}</h2>
          <div className="mt-4 grid gap-3 text-sm text-slate-300">
            <p>
              Tür: <strong className="text-white">{selectedPlant.type}</strong>
            </p>
            <p>
              Şehir/lokasyon: <strong className="text-white">{selectedPlant.city}</strong>
            </p>
            <p>
              Kurulu güç: <strong className="text-white">{selectedPlant.capacityMW} MW</strong>
            </p>
            <p>
              Devreye giriş yılı: <strong className="text-white">{selectedPlant.commissioningYear}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onChangeScreen("dashboard");
            }}
            className="mt-5 block w-full rounded-md border border-femergy-green/30 bg-femergy-green/10 px-4 py-3 text-center text-sm font-semibold text-femergy-green"
          >
            Dashboard ekranına git
          </button>
        </section>

        <section className="panel rounded-lg p-5">
          <p className="text-xs uppercase text-femergy-teal">Portföy</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <MetricCard title="RES" value={String(enerjisaPlants.filter((plant) => plant.type === "RES").length)} icon={Wind} tone="green" />
            <MetricCard title="GES" value={String(enerjisaPlants.filter((plant) => plant.type === "GES").length)} icon={Sun} tone="yellow" />
            <MetricCard title="HES" value={String(enerjisaPlants.filter((plant) => plant.type === "HES").length)} icon={Waves} tone="blue" />
            <MetricCard title="Hibrit" value={String(enerjisaPlants.filter((plant) => plant.type === "HIBRIT").length)} icon={BatteryCharging} tone="teal" />
          </div>
        </section>
      </aside>
    </div>
  );
}
