import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { play } from "./sound.ts";
import { Spring } from "./spring.ts";
import { WheelSteps } from "./wheel.ts";
import { isZooming } from "./zoom.ts";

/**
 * The remote.
 *
 * One item is always "on", like on an Apple TV. Three things can move it:
 *
 *  - Arrow keys go one item at a time.
 *  - A captured mouse (pointer lock) works like the touch surface of a Siri Remote. Small movements
 *    tilt the item that is on, and a longer one goes to the next item in that direction.
 *  - A free mouse turns on the item under it, and tilts it from where the cursor is.
 *
 * With a captured mouse, a wheel goes from row to row too. With a cursor, it scrolls like anywhere.
 *
 * Items are elements with `data-tv="<id>"`, and they belong to the closest `data-row`. They are in a
 * screen (`data-screen`), or in something over it that takes the remote, like a menu (`data-over`).
 * The tilt goes straight to CSS variables, because it changes every frame and React doesn't need to
 * know.
 */

type Vec = { x: number; y: number };
export type Direction = "left" | "right" | "up" | "down";

/** How far a captured mouse travels, in pixels, before the next item turns on. */
const SWIPE = { x: 130, y: 110 };
/** Some browsers report one huge movement right after the lock. */
const MAX_MOVEMENT = 60;
/** How much of a swipe an item leans when it turns on, as a push in the direction of travel. */
const PUSH = 15;
/** How much of that is left where there is no next item. */
const EDGE = 0.3;
/** The wall is far away, so it moves this much less than what is in front of it. */
const WALL = { scroll: 0.06, tilt: 10 };
/** With no movement for this long, the "finger" is off the remote and the item goes flat. */
const REST_MS = 700;
/** Holding an item for this long opens its menu. */
const HOLD_MS = 550;
/** Even a quick press shows for this long. */
export const PRESS_MS = 110;
/** How far a finger can slide, in pixels, and still press. */
const SLIDE = 10;

/** The item that was on in each screen, for when you come back to it. */
const places = new Map<string, string>();
export const rememberPlace = (screen: string, item: string) => places.set(screen, item);
export const forgetPlace = (screen: string) => places.delete(screen);

export type Remote = {
  /** A new screen is there. Turns on the item that was on the last time, with no movement. */
  arrive: () => void;
  /** Turns on an item in what is on top. */
  focus: (id: string) => void;
};

const KEYS: Record<string, Direction> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
};

const VECTORS: Record<Direction, Vec> = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
};

const clamp = (n: number, limit = 1) => Math.max(-limit, Math.min(limit, n));

const centerX = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.left + r.width / 2;
};

/** The item in that direction: along the row, or the nearest one in the row above or below. */
function findNext(rows: HTMLElement[][], current: HTMLElement, direction: Direction) {
  const row = rows.findIndex((items) => items.includes(current));
  if (row === -1) return rows[0]?.[0];
  const { x, y } = VECTORS[direction];
  if (x) return rows[row][rows[row].indexOf(current) + x];

  // A row can name the item to enter at, so that the buttons lead back to the app they belong to.
  const items = rows[row + y];
  const entry =
    items?.[0].closest<HTMLElement>("[data-row]")?.dataset[y > 0 ? "fromAbove" : "fromBelow"];
  const named = items?.find((item) => item.dataset.tv === entry);
  if (named) return named;

  const from = centerX(current);
  return items?.reduce((best, item) =>
    Math.abs(centerX(item) - from) < Math.abs(centerX(best) - from) ? item : best,
  );
}

export function useRemote(
  deviceRef: RefObject<HTMLElement | null>,
  wallRef: RefObject<HTMLElement | null>,
  /** Off while the intro is up. */
  enabled: boolean,
  handlers: {
    onMenu: (item: HTMLElement) => void;
    /** Closes what is on top, and says whether there was something. */
    onDismiss: () => boolean;
    /** Goes to the screen before this one, and says whether there is one. */
    onBack: () => boolean;
  },
) {
  const [locked, setLocked] = useState(false);
  const remote = useRef<Remote | null>(null);
  const handlersRef = useRef(handlers);
  useLayoutEffect(() => {
    handlersRef.current = handlers;
  });

  const lock = useCallback(() => {
    // Throws or rejects when the browser has no pointer lock, or right after Esc. Hovering still works.
    try {
      void Promise.resolve(deviceRef.current?.requestPointerLock()).catch(() => {});
    } catch {
      /* not supported */
    }
  }, [deviceRef]);

  // Before the browser paints, so that a screen never shows without an item on.
  useLayoutEffect(() => {
    const device = deviceRef.current;
    if (!device || !enabled) return;

    let current: HTMLElement | null = null;
    let frame = 0;
    let last = 0;
    let rest: ReturnType<typeof setTimeout> | undefined;
    const tilt = { x: new Spring(15, 0.8), y: new Spring(15, 0.8) };
    /** The same lean, but slow, for the wall. */
    const drift = { x: new Spring(4), y: new Spring(4) };
    /** What is scrolling now: the screen down, and rows sideways. */
    const camera = new Map<HTMLElement, Spring>();
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const swipe: Vec = { x: 0, y: 0 };
    /** The swipe is against the end of a list, which makes a sound only once. */
    let edge: Direction | null = null;
    const wheel = { x: new WheelSteps(70, 90), y: new WheelSteps() };
    let pressing: { item: HTMLElement; at: number; x: number; y: number } | null = null;
    let hold: ReturnType<typeof setTimeout> | undefined;
    /** The press became something else, so its click must not count. */
    let spent = false;

    const isLocked = () => document.pointerLockElement === device;
    const screen = () => device.querySelector<HTMLElement>("[data-screen]");
    const over = () => device.querySelector<HTMLElement>("[data-over]");
    const scope = () => over() ?? screen();
    /** What is over the screen has the remote for itself. */
    const inReach = (el: Element) => (over() ?? device).contains(el);
    const itemsIn = (row: Element) =>
      [...row.querySelectorAll<HTMLElement>("[data-tv]")].filter(
        (item) => item.getClientRects().length > 0,
      );
    const rows = () => {
      const list = [...(scope()?.querySelectorAll("[data-row]") ?? [])]
        .map(itemsIn)
        .filter((items) => items.length > 0);
      const header = over() ? null : device.querySelector(".tv-status");
      const status = header ? itemsIn(header) : [];
      if (!status.length) return list;
      // A page has its Back button on the same line, so they are one row.
      const top = list[0]?.[0].closest<HTMLElement>("[data-row]")?.dataset.row === "top";
      return top ? [[...list[0], ...status], ...list.slice(1)] : [status, ...list];
    };

    const draw = (now: number) => {
      // After a pause there is no last frame, and a slow frame must not become a jump.
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
      last = now;
      let moving = false;
      for (const spring of [tilt.x, tilt.y, drift.x, drift.y]) moving = spring.step(dt) || moving;
      for (const [el, spring] of camera) {
        const more = spring.step(dt);
        if (el.dataset.screen) el.scrollTop = spring.value;
        else el.scrollLeft = spring.value;
        if (more) moving = true;
        else camera.delete(el);
      }
      current?.style.setProperty("--tx", tilt.x.value.toFixed(4));
      current?.style.setProperty("--ty", tilt.y.value.toFixed(4));
      drawWall();
      last = moving ? now : 0;
      frame = moving ? requestAnimationFrame(draw) : 0;
    };
    const drawWall = () => {
      const top = screen()?.scrollTop ?? 0;
      device.toggleAttribute("data-scrolled", top > 60);
      if (!wallRef.current || still.matches) return;
      const x = -drift.x.value * WALL.tilt;
      const y = -drift.y.value * WALL.tilt - Math.min(top, 1200) * WALL.scroll;
      wallRef.current.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
    };
    const wake = () => {
      frame ||= requestAnimationFrame(draw);
    };
    const aim = (x: number, y: number) => {
      tilt.x.target = drift.x.target = clamp(x);
      tilt.y.target = drift.y.target = clamp(y);
      wake();
    };

    /** Scrolls with a spring, so that the next move can start before this one ends. */
    const pan = (el: HTMLElement, to: number, jump: boolean) => {
      const isRoot = Boolean(el.dataset.screen);
      const max = isRoot ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
      const target = Math.max(0, Math.min(max, to));
      let spring = camera.get(el);
      if (!spring) {
        spring = new Spring(isRoot ? 8.5 : 9, 1, 0.3);
        spring.value = isRoot ? el.scrollTop : el.scrollLeft;
        camera.set(el, spring);
      }
      spring.target = target;
      if (still.matches || jump) {
        spring.jump(target);
        el[isRoot ? "scrollTop" : "scrollLeft"] = target;
      }
      wake();
    };
    const turnOn = (item: HTMLElement) => {
      if (item === current) return;
      if (current) {
        delete current.dataset.on;
        current.style.removeProperty("--tx");
        current.style.removeProperty("--ty");
        tilt.x.jump(0);
        tilt.y.jump(0);
      }
      current = item;
      item.dataset.on = "";
      const key = item.closest<HTMLElement>("[data-screen]")?.dataset.screen;
      if (key) places.set(key, item.dataset.tv!);
      item.dispatchEvent(new CustomEvent("tv-on", { bubbles: true }));
    };

    const find = (id: string | undefined) =>
      id ? (over() ?? device).querySelector<HTMLElement>(`[data-tv="${CSS.escape(id)}"]`) : null;
    const first = () => find(scope()?.dataset.initial) ?? rows()[0]?.[0];

    /** The item that is on. Items come and go, so it can need another one. */
    const live = () => {
      if (!current?.isConnected || !inReach(current)) {
        const next = find(current?.dataset.tv) ?? first();
        if (next) turnOn(next);
      }
      return current;
    };

    const reveal = (item: HTMLElement, jump = false) => {
      const root = item.closest<HTMLElement>("[data-screen]");
      if (!root) {
        // The buttons beside the clock only show at the top.
        const under = screen();
        if (under && !over()) pan(under, 0, jump);
        return;
      }
      const section = item.closest<HTMLElement>("[data-section]");
      const top = section?.offsetTop ?? 0;
      // The first section fills the screen, so it shows from its top.
      pan(root, top && top - (root.clientHeight - section!.offsetHeight) / 2, jump);

      const row = item.closest<HTMLElement>("[data-row]");
      if (row && row.scrollWidth > row.clientWidth) {
        pan(row, item.offsetLeft - (row.clientWidth - item.offsetWidth) / 2, jump);
      }
    };

    remote.current = {
      arrive: () => {
        camera.clear();
        const item = find(places.get(screen()?.dataset.screen ?? "")) ?? first();
        if (!item) return;
        turnOn(item);
        reveal(item, true);
        drawWall();
      },
      focus: (id) => {
        const item = find(id) ?? first();
        if (!item) return;
        item.focus({ preventScroll: true });
        turnOn(item);
      },
    };

    const move = (direction: Direction, quiet = false) => {
      const from = live();
      if (!from || isZooming()) return false;
      release();
      const next = findNext(rows(), from, direction);
      const { x, y } = VECTORS[direction];
      if (next) {
        next.focus({ preventScroll: true });
        turnOn(next);
        reveal(next);
      }
      if (next || !quiet) play(next ? "move" : "edge");
      // A push in the direction of travel. At an edge, the same item leans and falls back.
      const push = next ? PUSH : PUSH * EDGE;
      tilt.x.velocity += x * push;
      tilt.y.velocity += y * push;
      aim(0, 0);
      return Boolean(next);
    };

    const pressDown = (item: HTMLElement, x = 0, y = 0) => {
      if (isZooming()) return;
      release();
      pressing = { item, at: performance.now(), x, y };
      spent = false;
      item.dataset.press = "";
      play("press");
      hold = setTimeout(() => {
        // A button has nothing to share, and neither has a card without a link.
        if (!(item instanceof HTMLAnchorElement)) return;
        release();
        spent = true;
        handlersRef.current.onMenu(item);
      }, HOLD_MS);
    };
    /** Lets go, and gives back what was pressed. */
    const release = () => {
      clearTimeout(hold);
      const done = pressing;
      pressing = null;
      if (done) {
        const shown = performance.now() - done.at;
        setTimeout(() => delete done.item.dataset.press, Math.max(0, PRESS_MS - shown));
      }
      return done?.item;
    };
    const openMenu = (item: HTMLElement | null | undefined) => {
      release();
      spent = true;
      if (item instanceof HTMLAnchorElement && !isZooming()) handlersRef.current.onMenu(item);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (pressing && Math.hypot(e.clientX - pressing.x, e.clientY - pressing.y) > SLIDE) {
        if (e.pointerType !== "mouse") release();
      }
      if (e.pointerType !== "mouse") return;

      if (!isLocked()) {
        // When something scrolls under a resting mouse, browsers say that it moved by 0.
        if (!e.movementX && !e.movementY) return;
        const item = (e.target as Element).closest<HTMLElement>("[data-tv]");
        if (!item || !inReach(item)) return aim(0, 0);
        turnOn(item);
        const r = item.getBoundingClientRect();
        aim(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
        return;
      }

      swipe.x += clamp(e.movementX, MAX_MOVEMENT) / SWIPE.x;
      swipe.y += clamp(e.movementY, MAX_MOVEMENT) / SWIPE.y;
      const sideways = Math.abs(swipe.x) > Math.abs(swipe.y);
      const distance = sideways ? swipe.x : swipe.y;
      const back = distance < 0;
      const direction = sideways ? (back ? "left" : "right") : back ? "up" : "down";
      const from = live();
      const blocked = !from || !findNext(rows(), from, direction);
      if (edge && edge !== direction && Math.abs(distance) > 0.3) edge = null;
      if (Math.abs(distance) >= 1) {
        if (!blocked) {
          move(direction);
          edge = null;
          swipe.x = swipe.y = 0;
        } else {
          if (edge !== direction) play("edge");
          edge = direction;
          swipe.x = clamp(swipe.x);
          swipe.y = clamp(swipe.y);
        }
      }
      const give = blocked ? EDGE : 1;
      aim(swipe.x * (sideways ? give : 1), swipe.y * (sideways ? 1 : give));

      clearTimeout(rest);
      rest = setTimeout(() => {
        swipe.x = swipe.y = 0;
        aim(0, 0);
      }, REST_MS);
    };

    const onPointerDown = (e: PointerEvent) => {
      spent = false;
      const top = over();
      if (isLocked()) {
        // While the mouse is captured, everything lands on the device.
        if (e.button === 0) {
          const item = live();
          if (item) pressDown(item);
        } else if (e.button === 2 && !top) openMenu(live());
        else if (e.button === 2) handlersRef.current.onDismiss();
        return;
      }
      const target = e.target as Element;
      if (top && !top.contains(target)) {
        handlersRef.current.onDismiss();
        spent = true;
        return;
      }
      const item = target.closest<HTMLElement>("[data-tv]");
      if (item && e.button === 0 && !e.ctrlKey) pressDown(item, e.clientX, e.clientY);
    };
    const onPointerUp = () => void release();

    const onClick = (e: MouseEvent) => {
      if (spent && e.detail > 0) {
        spent = false;
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (isLocked()) {
        if (e.target === device) live()?.click();
        return;
      }
      const mouse = (e as PointerEvent).pointerType === "mouse";
      if (mouse && !(e.target as Element).closest("a, button, [data-tv]")) lock();
    };

    const onContextMenu = (e: MouseEvent) => {
      if (isLocked()) return e.preventDefault();
      const target = e.target as Element;
      const item = target.closest<HTMLElement>("a[data-tv]");
      if (!item && !target.closest("[data-over]")) return;
      e.preventDefault();
      // A long press already opened it.
      if (item && !over()) openMenu(item);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
      const direction = KEYS[e.key];
      const focused = document.activeElement;
      if (direction) {
        e.preventDefault();
        move(direction, e.repeat);
      } else if (e.key === "Enter" || e.key === " ") {
        // Buttons that the remote doesn't reach work by themselves.
        if (focused instanceof HTMLButtonElement && !focused.dataset.tv) return;
        e.preventDefault();
        const item = focused?.closest<HTMLElement>("[data-tv]") ?? live();
        if (item && !e.repeat && !pressing) pressDown(item);
      } else if (e.key === "Escape" || e.key === "Backspace" || e.code === "Backquote") {
        // Browsers always take the mouse back on Esc, so ` goes back without that.
        if (e.repeat) return;
        e.preventDefault();
        release();
        if (isZooming() || handlersRef.current.onDismiss()) return;
        if (handlersRef.current.onBack()) return;
        // At home, it goes to the first app.
        const item = first();
        if (!item) return;
        item.focus({ preventScroll: true });
        turnOn(item);
        reveal(item);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") release()?.click();
    };

    const onWheel = (e: WheelEvent) => {
      if (!isLocked() || e.ctrlKey) return camera.clear();
      e.preventDefault();
      if (isZooming()) return;
      // Firefox can count in lines.
      const unit = e.deltaMode ? 40 : 1;
      const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      const delta = (sideways ? e.deltaX : e.deltaY) * unit;
      const step = (sideways ? wheel.x : wheel.y).add(delta, e.timeStamp);
      if (step) move(sideways ? (step > 0 ? "right" : "left") : step > 0 ? "down" : "up");
    };
    /** A finger scrolls by itself, and the camera lets go. */
    const letGo = () => camera.clear();

    const onFocusIn = (e: FocusEvent) => {
      const item = (e.target as Element).closest<HTMLElement>("[data-tv]");
      if (item && item !== current && inReach(item)) {
        turnOn(item);
        // Tab and screen readers get here without `move`. A mouse press does too, and must not scroll.
        if (item.matches(":focus-visible")) reveal(item);
      }
    };

    const onLockChange = () => {
      swipe.x = swipe.y = 0;
      aim(0, 0);
      release();
      setLocked(isLocked());
    };
    const onLeave = () => aim(0, 0);

    remote.current.arrive();
    // The click that ends the intro also captures the mouse, maybe before this listens for it.
    setLocked(isLocked());
    const events = new AbortController();
    const { signal } = events;
    device.addEventListener("pointermove", onPointerMove, { signal });
    device.addEventListener("pointerleave", onLeave, { signal });
    device.addEventListener("pointerdown", onPointerDown, { signal });
    window.addEventListener("pointerup", onPointerUp, { signal });
    window.addEventListener("pointercancel", onPointerUp, { signal });
    window.addEventListener("blur", onPointerUp, { signal });
    // First, so that a click that doesn't count reaches nothing else.
    device.addEventListener("click", onClick, { signal, capture: true });
    device.addEventListener("contextmenu", onContextMenu, { signal });
    device.addEventListener("wheel", onWheel, { signal, passive: false });
    device.addEventListener("touchstart", letGo, { signal, passive: true });
    device.addEventListener("scroll", drawWall, { signal, passive: true, capture: true });
    device.addEventListener("focusin", onFocusIn, { signal });
    window.addEventListener("keydown", onKeyDown, { signal });
    window.addEventListener("keyup", onKeyUp, { signal });
    document.addEventListener("pointerlockchange", onLockChange, { signal });
    return () => {
      events.abort();
      remote.current = null;
      cancelAnimationFrame(frame);
      clearTimeout(rest);
      release();
      if (isLocked()) document.exitPointerLock();
    };
  }, [deviceRef, wallRef, lock, enabled]);

  return { remote, locked, lock };
}
