import type { AnyRouter, RouterHistory } from "@tanstack/react-router";

import { play } from "./sound.ts";
import { face, isZooming, until, zoom } from "./zoom.ts";

const screen = () => document.querySelector("[data-screen]");
/** The whole page: a screen of the TV, or anything else on the site. Scripts come first in the body. */
const page = () =>
  screen() ?? [...document.body.children].find((el) => el.getBoundingClientRect().height > 0);
/** The app that leads to `path`, or else the item that was on, such as the button that led there. */
const leadsTo = (path: string) =>
  face(
    screen()?.querySelector(`.tv-app[href="${CSS.escape(path)}"]`) ??
      screen()?.querySelector("[data-on]"),
  );

const isTv = (path: string) => /^\/portfolio(\/|$)/.test(path);

/**
 * Plays the zoom for the browser's own Back and Forward buttons too.
 *
 * The browser changes the address first, so nobody can ask for an animation by then. But the router
 * puts every new page on the screen through `startViewTransition`, and this goes around it.
 */
export function zoomThroughHistory(router: AnyRouter) {
  if (typeof document === "undefined") return;
  let step: "BACK" | "FORWARD" | null = null;
  let drawn = false;
  // First, because the router hears about it from its history, which listens for the same event.
  window.addEventListener(
    "popstate",
    (e) => {
      // A swipe on a trackpad or a phone already moved the page.
      drawn = Boolean(
        (e as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition,
      );
    },
    { capture: true },
  );
  const history: RouterHistory = router.history;
  history.subscribe(({ action }) => {
    step = action.type === "BACK" || action.type === "FORWARD" ? action.type : null;
  });

  const commit = router.startViewTransition;
  router.startViewTransition = async (update) => {
    const direction = drawn || isZooming() ? null : step;
    step = null;
    drawn = false;
    const from = router.stores.resolvedLocation.get()?.pathname ?? "";
    const to = router.latestLocation.pathname;
    if (!direction || from === to) return commit(update);

    const before = screen();
    const render = async () => {
      await update();
      await until(() => (isTv(to) ? screen() && screen() !== before : !before?.isConnected));
    };
    if (direction === "BACK" && isTv(to)) {
      play("close");
      await zoom("out", page(), render, () => leadsTo(from));
    } else if (direction === "FORWARD" && isTv(from)) {
      play("open");
      await zoom("in page", leadsTo(to), render, page);
    } else {
      await commit(update);
    }
  };
}
