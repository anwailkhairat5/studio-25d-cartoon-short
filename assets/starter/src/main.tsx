import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { HadiahHeadlessRenderer } from "./components/HadiahProductionPlayer";
import { RokiHeadlessRenderer } from "./components/RokiProductionPlayer";

const params = new URLSearchParams(window.location.search);
const mode = params.get("mode");
const isRender = params.get("render") === "1";
const isHadiahRender = mode === "hadiah" && isRender;
const isRokiRender = mode === "roki" && isRender;
const initialFrame = Number(params.get("frame") ?? "0") || 0;
const showSubtitles = params.get("subs") !== "0";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {isRokiRender ? (
      <RokiHeadlessRenderer initialFrame={initialFrame} showSubtitles={showSubtitles} />
    ) : isHadiahRender ? (
      <HadiahHeadlessRenderer initialFrame={initialFrame} showSubtitles={showSubtitles} />
    ) : (
      <App />
    )}
  </StrictMode>
);
