import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { HadiahHeadlessRenderer } from "./components/HadiahProductionPlayer";
import { RokiHeadlessRenderer } from "./components/RokiProductionPlayer";
import { VfxShowcasePlayer } from "./components/VfxShowcasePlayer";
import { SneezeHeadlessRenderer } from "./components/SneezeProductionPlayer";
import { BatteryHeadlessRenderer } from "./components/BatteryProductionPlayer";
import { ProfilePortraitRenderer } from "./components/ProfilePortraitRenderer";

const params = new URLSearchParams(window.location.search);
const mode = params.get("mode");
const isRender = params.get("render") === "1";
const isHadiahRender = mode === "hadiah" && isRender;
const isRokiRender = mode === "roki" && isRender;
const isVfxTest = mode === "vfxtest" && isRender;
const isSneezeRender = mode === "sneeze" && isRender;
const isBatteryRender = mode === "battery" && isRender;
const isPortrait = mode === "portrait";
const portraitChar = params.get("char") === "mila" ? "mila" : "raka";
const initialFrame = Number(params.get("frame") ?? "0") || 0;
const showSubtitles = params.get("subs") !== "0";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {isPortrait ? (
      <ProfilePortraitRenderer charId={portraitChar} />
    ) : isVfxTest ? (
      <VfxShowcasePlayer />
    ) : isBatteryRender ? (
      <BatteryHeadlessRenderer initialFrame={initialFrame} showSubtitles={showSubtitles} />
    ) : isSneezeRender ? (
      <SneezeHeadlessRenderer initialFrame={initialFrame} />
    ) : isRokiRender ? (
      <RokiHeadlessRenderer initialFrame={initialFrame} showSubtitles={showSubtitles} />
    ) : isHadiahRender ? (
      <HadiahHeadlessRenderer initialFrame={initialFrame} showSubtitles={showSubtitles} />
    ) : (
      <App />
    )}
  </StrictMode>
);
