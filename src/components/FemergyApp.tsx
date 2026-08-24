"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { mobileScreens, type ScreenKey } from "@/config/screens";
import { defaultPlant } from "@/data/enerjisaPlants";
import { DigitalTwinSimulation } from "@/components/DigitalTwinSimulation";
import { Header } from "@/components/Header";
import { MiniChatbot } from "@/components/MiniChatbot";
import { ScenarioTable } from "@/components/ScenarioTable";
import { Sidebar } from "@/components/Sidebar";
import { AiRecommendationsScreen } from "@/components/screens/AiRecommendationsScreen";
import { DashboardScreen } from "@/components/screens/DashboardScreen";
import { NewSiteScreen } from "@/components/screens/NewSiteScreen";
import { PlantSelectionScreen } from "@/components/screens/PlantSelectionScreen";
import { ProfileScreen } from "@/components/screens/ProfileScreen";
import { ProfitScreen } from "@/components/screens/ProfitScreen";
import { ReportsScreen } from "@/components/screens/ReportsScreen";
import {
  buildFinancialSummary,
  buildContextualRecommendation,
  buildMockRecommendation,
  buildScenarioRows,
  buildContextualXaiOutput,
  getDefaultControls,
  simulatePlant
} from "@/lib/mockEngine";
import {
  createNewSiteControls,
  createNewSitePlant,
  defaultNewSiteConfig
} from "@/lib/newSite";
import type { ModelPrediction, Plant, PlantWeather, RecommendationOutput, RecommendationSource, UserProfile } from "@/lib/types";
import { buildWeatherDrivenSimulation } from "@/lib/weatherDrivenForecast";

const apiKeyStorageKey = "femergy_session_api_key";
const weatherAutoRefreshMs = 10 * 60 * 1000;

interface FemergyAppProps {
  initialScreen?: ScreenKey;
}

export function FemergyApp({ initialScreen = "plant-selection" }: FemergyAppProps) {
  const [activeScreen, setActiveScreen] = useState<ScreenKey>(initialScreen);
  const [selectedPlant, setSelectedPlant] = useState<Plant>(defaultPlant);
  const [controls, setControls] = useState(() => getDefaultControls(defaultPlant));
  const [apiKey, setApiKey] = useState("");
  const [showApiKey, setShowApiKey] = useState(false);
  const [recommendationSource, setRecommendationSource] = useState<RecommendationSource>("mock");
  const [recommendation, setRecommendation] = useState<RecommendationOutput>(() =>
    buildMockRecommendation(simulatePlant(defaultPlant, getDefaultControls(defaultPlant)).result)
  );
  const [userProfile, setUserProfile] = useState<UserProfile>({
    fullName: "Ayşe Yılmaz",
    email: "ayse.yilmaz@femergy.ai",
    organization: "Femergy Enerji",
    role: "Operasyon yöneticisi"
  });
  const [recommendationLoading, setRecommendationLoading] = useState(false);
  const [newSitePosition, setNewSitePosition] = useState<{ lat: number; lng: number } | null>(null);
  const [newSiteAnalyzed, setNewSiteAnalyzed] = useState(false);
  const [newSiteConfig, setNewSiteConfig] = useState(defaultNewSiteConfig);
  const [weather, setWeather] = useState<PlantWeather | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState("");
  const [modelPrediction, setModelPrediction] = useState<ModelPrediction | null>(null);
  const [modelPredictionLoading, setModelPredictionLoading] = useState(false);
  const [modelPredictionError, setModelPredictionError] = useState("");

  const weatherMatchesSelectedPlant = Boolean(
    weather &&
      Math.abs(weather.latitude - selectedPlant.lat) < 0.05 &&
      Math.abs(weather.longitude - selectedPlant.lng) < 0.05
  );
  const selectedPlantWeather = weatherMatchesSelectedPlant ? weather : null;
  const isWeatherDrivenSimulation = Boolean(selectedPlantWeather?.forecast.length);
  const simulation = useMemo(
    () =>
      selectedPlantWeather?.forecast.length
        ? buildWeatherDrivenSimulation(selectedPlant, controls, selectedPlantWeather)
        : simulatePlant(selectedPlant, controls),
    [controls, selectedPlant, selectedPlantWeather]
  );
  const scenarioRows = useMemo(() => buildScenarioRows(selectedPlant, controls), [selectedPlant, controls]);
  const financial = useMemo(
    () => buildFinancialSummary(selectedPlant, controls, simulation.result),
    [selectedPlant, controls, simulation.result]
  );
  const xai = useMemo(
    () => buildContextualXaiOutput(selectedPlant, simulation.result, modelPrediction, selectedPlantWeather, simulation.forecast),
    [modelPrediction, selectedPlant, selectedPlantWeather, simulation.forecast, simulation.result]
  );
  const contextualRecommendation = useMemo(
    () => buildContextualRecommendation(selectedPlant, simulation.result, selectedPlantWeather, modelPrediction, simulation.forecast),
    [modelPrediction, selectedPlant, selectedPlantWeather, simulation.forecast, simulation.result]
  );
  const newSitePlant = useMemo(() => createNewSitePlant(newSiteConfig, newSitePosition), [newSiteConfig, newSitePosition]);
  const newSiteControls = useMemo(() => createNewSiteControls(newSiteConfig), [newSiteConfig]);
  const newSiteSimulation = useMemo(() => simulatePlant(newSitePlant, newSiteControls), [newSitePlant, newSiteControls]);
  const windTotal = useMemo(() => simulation.forecast.reduce((sum, point) => sum + point.wind, 0), [simulation.forecast]);
  const solarTotal = useMemo(() => simulation.forecast.reduce((sum, point) => sum + point.solar, 0), [simulation.forecast]);
  const hydroTotal = useMemo(() => simulation.forecast.reduce((sum, point) => sum + point.hydro, 0), [simulation.forecast]);

  useEffect(() => {
    const storedKey = sessionStorage.getItem(apiKeyStorageKey);
    if (!storedKey) return;
    const timer = window.setTimeout(() => setApiKey(storedKey), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const loadWeather = useCallback(
    async (signal?: AbortSignal) => {
      setWeatherLoading(true);
      setWeatherError("");

      try {
        const params = new URLSearchParams({
          lat: String(selectedPlant.lat),
          lng: String(selectedPlant.lng)
        });
        const response = await fetch(`/api/weather?${params.toString()}`, { signal });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error ?? "Hava durumu verisi alınamadı.");
        }

        setWeather(data.weather ?? null);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setWeather(null);
        setWeatherError("Canlı hava verisi şu an alınamadı. Daha sonra tekrar deneyebilirsin.");
      } finally {
        if (!signal?.aborted) {
          setWeatherLoading(false);
        }
      }
    },
    [selectedPlant.lat, selectedPlant.lng]
  );

  useEffect(() => {
    const controller = new AbortController();
    void Promise.resolve().then(() => loadWeather(controller.signal));
    return () => controller.abort();
  }, [loadWeather]);

  useEffect(() => {
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") {
        void loadWeather();
      }
    };

    const intervalId = window.setInterval(refreshWhenVisible, weatherAutoRefreshMs);
    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [loadWeather]);

  const loadModelPrediction = useCallback(
    async (signal?: AbortSignal) => {
      if (selectedPlant.id !== "bandirma-hibrit-bess") {
        setModelPrediction(null);
        setModelPredictionError("");
        setModelPredictionLoading(false);
        return;
      }

      setModelPredictionLoading(true);
      setModelPredictionError("");

      try {
        const response = await fetch("/api/model-prediction", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            selectedPlant,
            controls,
            weather,
            result: simulation.result
          }),
          signal
        });
        const data = await response.json();
        const prediction = (data.prediction ?? data) as ModelPrediction;
        setModelPrediction(prediction);
        setModelPredictionError(prediction.available ? "" : prediction.error ?? "");
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setModelPrediction(null);
        setModelPredictionError("Model tahmini şu an alınamadı.");
      } finally {
        if (!signal?.aborted) {
          setModelPredictionLoading(false);
        }
      }
    },
    [controls, selectedPlant, simulation.result, weather]
  );

  const shouldLoadModelPrediction =
    selectedPlant.id !== "bandirma-hibrit-bess" || weatherMatchesSelectedPlant || Boolean(weatherError && !weatherLoading);

  useEffect(() => {
    if (!shouldLoadModelPrediction) return;
    const controller = new AbortController();
    void Promise.resolve().then(() => loadModelPrediction(controller.signal));
    return () => controller.abort();
  }, [loadModelPrediction, shouldLoadModelPrediction]);

  const changeScreen = (screen: ScreenKey) => {
    setActiveScreen(screen);
    const nextUrl = screen === "plant-selection" ? "/" : `/?screen=${screen}`;
    window.history.replaceState(null, "", nextUrl);
  };

  const selectPlant = (plant: Plant, openDashboard = false) => {
    const defaultControls = getDefaultControls(plant);
    setSelectedPlant(plant);
    setControls(defaultControls);
    setWeather(null);
    setWeatherError("");
    setModelPrediction(null);
    setRecommendationSource("mock");
    const nextSimulation = simulatePlant(plant, defaultControls);
    setRecommendation(buildContextualRecommendation(plant, nextSimulation.result, null, null, nextSimulation.forecast));
    if (openDashboard) {
      changeScreen("dashboard");
    }
  };

  const saveApiKey = () => {
    sessionStorage.setItem(apiKeyStorageKey, apiKey);
  };

  const clearApiKey = () => {
    sessionStorage.removeItem(apiKeyStorageKey);
    setApiKey("");
    setShowApiKey(false);
  };

  const generateRecommendation = async () => {
    setRecommendationLoading(true);
    const storedKey = sessionStorage.getItem(apiKeyStorageKey) ?? "";

    try {
      const response = await fetch("/api/recommendation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: storedKey,
          context: {
            selectedPlant,
            productionForecast: simulation.forecast,
            windStatus: { dailyMWh: windTotal, share: windTotal / Math.max(1, simulation.result.totalProductionMWh) },
            marketPrices: simulation.forecast.map((point) => ({ hour: point.hour, price: point.price })),
            liveWeather: weather,
            modelPrediction,
            contextualRecommendation,
            gridLimit: controls.gridLimitMW,
            scenarioResults: scenarioRows,
            result: simulation.result
          }
        })
      });
      const data = await response.json();
      setRecommendation(data.recommendation ?? contextualRecommendation);
      setRecommendationSource(data.source === "openai" ? "openai" : "mock");
    } catch {
      setRecommendation(contextualRecommendation);
      setRecommendationSource("mock");
    } finally {
      setRecommendationLoading(false);
    }
  };

  const activateNewSite = () => {
    setSelectedPlant(newSitePlant);
    setControls(newSiteControls);
    setWeather(null);
    setWeatherError("");
    setModelPrediction(null);
    setRecommendationSource("mock");
    setRecommendation(buildContextualRecommendation(newSitePlant, newSiteSimulation.result, null, null, newSiteSimulation.forecast));
    changeScreen("dashboard");
  };

  const renderContent = () => {
    switch (activeScreen) {
      case "plant-selection":
        return <PlantSelectionScreen selectedPlant={selectedPlant} onChangeScreen={changeScreen} onSelectPlant={selectPlant} />;
      case "new-site":
        return (
          <NewSiteScreen
            selectedPlant={selectedPlant}
            newSiteConfig={newSiteConfig}
            newSitePlant={newSitePlant}
            newSitePosition={newSitePosition}
            newSiteAnalyzed={newSiteAnalyzed}
            newSiteSimulation={newSiteSimulation}
            onActivateNewSite={activateNewSite}
            onAnalyzedChange={setNewSiteAnalyzed}
            onConfigChange={setNewSiteConfig}
            onPositionChange={setNewSitePosition}
          />
        );
      case "digital-twin":
        return <DigitalTwinSimulation plant={selectedPlant} controls={controls} result={simulation.result} onControlsChange={setControls} />;
      case "scenarios":
        return <ScenarioTable rows={scenarioRows} />;
      case "ai":
        return (
          <AiRecommendationsScreen
            selectedPlant={selectedPlant}
            recommendation={recommendationSource === "openai" ? recommendation : contextualRecommendation}
            recommendationLoading={recommendationLoading}
            recommendationSource={recommendationSource}
            result={simulation.result}
            xai={xai}
            weather={weather}
            modelPrediction={modelPrediction}
            onGenerateRecommendation={generateRecommendation}
          />
        );
      case "profit":
        return (
          <ProfitScreen
            controls={controls}
            financial={financial}
            result={simulation.result}
            scenarioRows={scenarioRows}
            windTotal={windTotal}
          />
        );
      case "reports":
        return (
          <ReportsScreen
            financial={financial}
            recommendation={recommendationSource === "openai" ? recommendation : contextualRecommendation}
            result={simulation.result}
            scenarioRows={scenarioRows}
            selectedPlant={selectedPlant}
          />
        );
      case "profile":
        return (
          <ProfileScreen
            apiKey={apiKey}
            showApiKey={showApiKey}
            userProfile={userProfile}
            onApiKeyChange={setApiKey}
            onClearApiKey={clearApiKey}
            onSaveApiKey={saveApiKey}
            onShowApiKeyChange={setShowApiKey}
            onUserProfileChange={setUserProfile}
          />
        );
      default:
        return (
          <DashboardScreen
            selectedPlant={selectedPlant}
            controls={controls}
            simulation={simulation}
            weather={weather}
            weatherError={weatherError}
            weatherLoading={weatherLoading}
            modelPrediction={modelPrediction}
            modelPredictionError={modelPredictionError}
            modelPredictionLoading={modelPredictionLoading}
            isWeatherDrivenSimulation={isWeatherDrivenSimulation}
            windTotal={windTotal}
            solarTotal={solarTotal}
            hydroTotal={hydroTotal}
            onRefreshWeather={() => void loadWeather()}
            onRefreshModelPrediction={() => void loadModelPrediction()}
          />
        );
    }
  };

  return (
    <div className="min-h-screen">
      <Sidebar activeScreen={activeScreen} onChange={changeScreen} />
      <main className="min-h-screen px-4 pb-8 sm:px-6 lg:pl-80 lg:pr-8">
        <Header activeScreen={activeScreen} selectedPlant={selectedPlant} />
        <div className="no-print mt-4 lg:hidden">
          <select
            value={activeScreen === "new-site" ? "plant-selection" : activeScreen}
            onChange={(event) => changeScreen(event.target.value as ScreenKey)}
            className="w-full rounded-md border border-white/10 bg-white px-3 py-3 text-slate-950"
          >
            {mobileScreens.map((screen) => (
              <option key={screen.key} value={screen.key}>
                {screen.label}
              </option>
            ))}
          </select>
        </div>
        <div className="py-6">{renderContent()}</div>
        <MiniChatbot selectedPlant={selectedPlant} result={simulation.result} weather={weather} modelPrediction={modelPrediction} />
      </main>
    </div>
  );
}
