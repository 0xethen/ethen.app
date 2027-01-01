import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { rememberPlace } from "./remote.ts";

const LEAVE_MS = 1100;

/** On the document and not in this file, because a hot reload in development runs the file again. */
const hasEntered = () =>
  typeof document !== "undefined" && "tvEntered" in document.documentElement.dataset;

const SEEN_KEY = "tv.seen";

function setEntered() {
  document.documentElement.dataset.tvEntered = "";
  try {
    sessionStorage.setItem(SEEN_KEY, "1");
  } catch {
    /* Storage is off, and a reload forgets it. */
  }
}

/**
 * The intro is for opening the TV. Coming back to it skips the intro, even when the page that you
 * come back from was reloaded in the meantime.
 */
function isReturning() {
  const [load] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  if (load?.type === "back_forward") return true;
  const openedHere = !load || /^\/(portfolio\/?)?$/.test(new URL(load.name).pathname);
  try {
    return !openedHere && sessionStorage.getItem(SEEN_KEY) !== null;
  } catch {
    return false;
  }
}

export type IntroPhase = "on" | "leaving" | "off";

/** The app that went to another site, so that coming back skips the intro and finds it. */
const AWAY_KEY = "tv.away";

export function goAway(app: string) {
  try {
    sessionStorage.setItem(AWAY_KEY, app);
  } catch {
    /* Storage is off, and the intro shows again. */
  }
}

function cameBack() {
  try {
    const app = sessionStorage.getItem(AWAY_KEY);
    sessionStorage.removeItem(AWAY_KEY);
    if (app) rememberPlace("home", app);
    return Boolean(app);
  } catch {
    return false;
  }
}

/** The black screen that the TV starts with. Any key, a click, or a tap goes past it. */
export function useIntro(wanted: boolean, onEnter: (byMouse: boolean) => void) {
  const [phase, setPhase] = useState<IntroPhase>(() => (hasEntered() || !wanted ? "off" : "on"));
  const enterRef = useRef(onEnter);
  useEffect(() => {
    enterRef.current = onEnter;
  });

  useLayoutEffect(() => {
    if (phase !== "on") return setEntered();
    // Both, because the first one also finds the app that you left.
    const back = cameBack();
    if (back || isReturning()) setPhase("off");
  }, [phase]);

  const enter = (byMouse: boolean) => {
    if (hasEntered()) return;
    setEntered();
    setPhase("leaving");
    enterRef.current(byMouse);
  };

  useEffect(() => {
    if (phase === "leaving") {
      const timer = setTimeout(() => setPhase("off"), LEAVE_MS);
      return () => clearTimeout(timer);
    }
    if (phase !== "on") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (["Tab", "Shift", "CapsLock", "Escape"].includes(e.key) || /^F\d/.test(e.key)) return;
      // Otherwise the page scrolls, or the button is pressed a second time.
      e.preventDefault();
      enter(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase]);

  return { phase, enter };
}

export function Intro({
  leaving,
  onEnter,
}: {
  leaving: boolean;
  onEnter: (byMouse: boolean) => void;
}) {
  return (
    <button
      type="button"
      className="tv-intro"
      data-leaving={leaving || undefined}
      disabled={leaving}
      onClick={(e) => onEnter((e.nativeEvent as PointerEvent).pointerType === "mouse")}
    >
      <span className="tv-intro-logo">ethn</span>
      <span className="tv-intro-hint">
        <span className="tv-for-mouse">Click to enter</span>
        <span className="tv-for-touch">Tap to enter</span>
      </span>
      {/* Without scripts, nothing could take the black screen away. */}
      <noscript>
        <style>{".tv-intro{display:none!important}"}</style>
      </noscript>
    </button>
  );
}
