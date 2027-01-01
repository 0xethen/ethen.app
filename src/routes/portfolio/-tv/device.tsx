import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { flushSync } from "react-dom";
import { useLocation, useRouter } from "@tanstack/react-router";
import { IconDeviceRemote, IconVolume, IconVolumeOff } from "@tabler/icons-react";

import type { App, PageApp } from "./apps.tsx";
import { goAway, Intro, useIntro, type IntroPhase } from "./intro.tsx";
import { AppMenu, type MenuFor } from "./menu.tsx";
import { forgetPlace, PRESS_MS, useRemote, type Remote } from "./remote.ts";
import { isMuted, loadSounds, play, setMuted } from "./sound.ts";
import { face, isZooming, reveal, until, zoom } from "./zoom.ts";

export type Shot = PageApp["page"]["shots"][number];

type Tv = {
  remote: RefObject<Remote | null>;
  intro: IntroPhase;
  /** Zooms into the app's page, or into the app itself when `href` leaves the TV. */
  open: (app: App, href: string, from: HTMLElement) => Promise<void>;
  /** Zooms out of an app's page. */
  back: () => void;
  view: (shot: Shot, from: HTMLElement) => void;
};

const TvContext = createContext<Tv | null>(null);

export function useTv() {
  const tv = useContext(TvContext);
  if (!tv) throw new Error("This only works inside the TV");
  return tv;
}

declare module "@tanstack/react-router" {
  interface HistoryState {
    /** The page before this one is on the TV too, so going back stays here. */
    fromTv?: boolean;
  }
}

const HOME = "/portfolio";
/** A page that doesn't answer must not leave its splash up forever. */
const SPLASH_LIMIT = 10_000;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const pageId = (path: string) => path.replace(/\/$/, "").split("/")[2];

/** Everything that stays while the screens change: the wall, the remote, the sounds, the clock. */
export function Device({ children }: { children: ReactNode }) {
  const router = useRouter();
  const path = useLocation({ select: (l) => l.pathname });
  const device = useRef<HTMLDivElement>(null);
  const wall = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState<MenuFor | null>(null);
  const [splash, setSplash] = useState<{ app: App; from: HTMLElement } | null>(null);
  const [shot, setShot] = useState<{ shot: Shot; from: HTMLElement } | null>(null);

  const lockRef = useRef(() => {});
  // Somebody who follows a link to a project wants the project, so only the home screen has it.
  const { phase, enter } = useIntro(!pageId(path), (byMouse) => {
    play("enter");
    // A click is the one moment when a browser lets a page take the mouse.
    if (byMouse) lockRef.current();
  });

  const screen = (id: string) => device.current?.querySelector(`[data-screen="${id}"]`);

  const closeMenu = () => {
    if (!menu) return;
    flushSync(() => setMenu(null));
    remote.current?.focus(menu.item.dataset.tv ?? "");
  };
  const closeShot = () => {
    if (!shot || isZooming()) return;
    play("close");
    void zoom(
      "out",
      device.current?.querySelector(".tv-viewer"),
      () => flushSync(() => setShot(null)),
      () => face(shot.from),
    ).then(() => remote.current?.focus(shot.from.dataset.tv ?? ""));
  };

  const back = () => {
    const from = pageId(path);
    if (!from || isZooming()) return;
    // history.ts has the zoom for it, because it's the same as the browser's own button.
    if (router.state.location.state.fromTv) return router.history.back();
    play("close");
    const before = screen(from);
    void zoom(
      "out",
      before,
      async () => {
        await router.navigate({ to: HOME, replace: true });
        await until(() => !before?.isConnected && device.current?.querySelector("[data-screen]"));
      },
      () => face(device.current?.querySelector(`[data-screen] [data-tv="${from}"].tv-app`)),
    );
  };

  const { remote, locked, lock } = useRemote(device, wall, phase !== "on", {
    onMenu: (item) => {
      if (!(item instanceof HTMLAnchorElement)) return;
      play("menu");
      const name = item.querySelector(".tv-label, .tv-card-title")?.textContent;
      setMenu({ item, name: name ?? item.textContent ?? "" });
    },
    onDismiss: () => {
      closeMenu();
      closeShot();
      return Boolean(menu ?? shot);
    },
    onBack: () => {
      back();
      return Boolean(pageId(path));
    },
  });
  useLayoutEffect(() => {
    lockRef.current = lock;
  });

  const open: Tv["open"] = async (app, href, from) => {
    if (isZooming()) return;
    const internal = href.startsWith("/");
    const toPage = href.startsWith(`${HOME}/`);
    // Let the press be seen, and have the page ready, so that it zooms without a hitch.
    await Promise.all([
      sleep(PRESS_MS - 20),
      internal && Promise.race([router.preloadRoute({ to: href }).catch(() => {}), sleep(700)]),
      toPage && app.art && Promise.race([load(app.art), sleep(500)]),
    ]);
    play("open");

    if (toPage) {
      const id = pageId(href);
      const before = device.current?.querySelector("[data-screen]");
      forgetPlace(id);
      await zoom(
        "in page",
        face(from),
        async () => {
          await router.navigate({ to: href, state: { fromTv: true } });
          await until(() => !before?.isConnected && screen(id));
        },
        () => screen(id),
      );
      return;
    }

    await zoom(
      "in",
      face(from),
      () => flushSync(() => setSplash({ app, from })),
      () => device.current?.querySelector(".tv-splash"),
    );
    if (internal) {
      const before = device.current;
      await reveal(before?.querySelector(".tv-splash .tv-icon-front"), async () => {
        await router.navigate({ to: href });
        await until(() => !before?.isConnected);
      });
      return;
    }
    goAway(app.id);
    window.location.assign(href);
  };

  // The browser can bring this page back as it was, with the splash still up.
  useEffect(() => {
    if (!splash) return;
    const close = () =>
      zoom(
        "out",
        device.current?.querySelector(".tv-splash"),
        () => flushSync(() => setSplash(null)),
        () => face(splash.from),
      );
    const onShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      play("close");
      void close();
    };
    window.addEventListener("pageshow", onShow);
    const timer = setTimeout(() => void close(), SPLASH_LIMIT);
    return () => {
      window.removeEventListener("pageshow", onShow);
      clearTimeout(timer);
    };
  }, [splash]);

  // Whatever is over the screen takes the remote.
  const over = menu ? "menu" : shot ? "viewer" : null;
  useLayoutEffect(() => {
    if (over) remote.current?.focus("");
  }, [over, remote]);

  useEffect(loadSounds, []);

  // The app stays lit beside its menu.
  useLayoutEffect(() => {
    menu?.item.setAttribute("data-menu-for", "");
    return () => menu?.item.removeAttribute("data-menu-for");
  }, [menu]);

  // A browser's own Back button can leave something open over the next screen.
  useLayoutEffect(() => {
    setMenu(null);
    setShot(null);
  }, [path]);

  const actions = useRef({ open, back });
  useLayoutEffect(() => {
    actions.current = { open, back };
  });
  const tv = useMemo<Tv>(
    () => ({
      remote,
      intro: phase,
      open: (...args) => actions.current.open(...args),
      back: () => actions.current.back(),
      view: (next, from) => {
        if (isZooming()) return;
        play("open");
        void zoom(
          "in",
          face(from),
          () => flushSync(() => setShot({ shot: next, from })),
          () => device.current?.querySelector(".tv-viewer"),
        );
      },
    }),
    [remote, phase],
  );

  return (
    <TvContext value={tv}>
      {phase !== "off" && <Intro leaving={phase === "leaving"} onEnter={enter} />}
      <div
        ref={device}
        className="tv"
        data-locked={locked || undefined}
        data-intro={phase}
        data-menu={menu ? "" : undefined}
      >
        <div ref={wall} className="tv-wall" aria-hidden="true" />
        {children}
        <header
          className="tv-status"
          data-row="top"
          data-from-below="remote"
          inert={phase === "on"}
        >
          <button
            type="button"
            data-tv="remote"
            className="tv-item tv-hint"
            onClick={() => (locked ? document.exitPointerLock() : lock())}
          >
            <IconDeviceRemote aria-hidden="true" />
            {locked ? "Esc to use cursor" : "Click to use remote"}
          </button>
          <SoundButton />
          <Clock />
        </header>
        {shot && (
          <div className="tv-viewer" data-over data-initial="viewer-close">
            <div data-row="viewer">
              <button
                type="button"
                data-tv="viewer-close"
                className="tv-item tv-viewer-close"
                onClick={closeShot}
              >
                <img src={shot.shot.src} alt={shot.shot.alt} draggable={false} />
                <span>{shot.shot.caption}</span>
              </button>
            </div>
          </div>
        )}
        {menu && <AppMenu target={menu} onClose={closeMenu} />}
        {splash && (
          <div className="tv-splash" style={{ background: splash.app.tile }} role="status">
            <span className="tv-icon-front">{splash.app.icon}</span>
            <span className="sr-only">Opening {splash.app.name}</span>
          </div>
        )}
      </div>
    </TvContext>
  );
}

async function load(src: string) {
  const img = new Image();
  img.src = src;
  await img.decode().catch(() => {});
}

function SoundButton() {
  // The server can't know it.
  const [muted, setState] = useState(false);
  useEffect(() => setState(isMuted()), []);
  return (
    <button
      type="button"
      data-tv="sound"
      className="tv-item tv-sound"
      aria-label="Sounds"
      aria-pressed={!muted}
      onClick={() => {
        setMuted(!muted);
        setState(!muted);
        play("done");
      }}
    >
      {muted ? <IconVolumeOff aria-hidden="true" /> : <IconVolume aria-hidden="true" />}
    </button>
  );
}

function Clock() {
  // Empty until it is in the browser, because the server doesn't know the time zone.
  const [time, setTime] = useState("");
  useEffect(() => {
    const tick = () =>
      setTime(new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);
  return <time className="tv-clock">{time}</time>;
}
