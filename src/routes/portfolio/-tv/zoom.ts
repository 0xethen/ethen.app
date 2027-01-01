const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Waits for `find`. It polls, because nothing renders, and no frame comes, during the change. */
export async function until(find: () => unknown, limit = 2000) {
  for (const start = Date.now(); !find() && Date.now() - start < limit;) await sleep(5);
}

/** What grows or shrinks: the picture in an item, or the whole item. */
export const face = (item: Element | null | undefined) =>
  item?.querySelector("[data-face]") ?? item;

let busy = false;
export const isZooming = () => busy;

/**
 * Grows `from` into what `to` finds after `update`, or shrinks it, with a view transition. The
 * styles are under "The zoom" in tv.css. Without view transitions, or when somebody asked for less
 * motion, it only updates.
 */
export async function zoom(
  /** `page` also swaps what is inside: the logo leaves while the page arrives. */
  direction: "in" | "in page" | "out",
  from: Element | null | undefined,
  update: () => void | Promise<void>,
  to: () => Element | null | undefined,
) {
  if (busy) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!document.startViewTransition || still) return update();

  busy = true;
  const html = document.documentElement;
  html.dataset.tvZoom = direction;
  // The rest of the screen moves toward or away from the small one of the two.
  const aim = (el: Element | null | undefined) => {
    const r = el?.getBoundingClientRect();
    if (!r) return;
    html.style.setProperty("--zoom-x", `${r.left + r.width / 2}px`);
    html.style.setProperty("--zoom-y", `${r.top + r.height / 2}px`);
  };
  from?.setAttribute("data-zoom", "");
  if (direction !== "out") aim(from);
  let end: Element | null | undefined;
  try {
    const transition = document.startViewTransition(async () => {
      from?.removeAttribute("data-zoom");
      await update();
      end = to();
      end?.setAttribute("data-zoom", "");
      if (direction === "out") aim(end);
    });
    await transition.finished;
  } finally {
    from?.removeAttribute("data-zoom");
    end?.removeAttribute("data-zoom");
    delete html.dataset.tvZoom;
    busy = false;
  }
}

/**
 * Goes from the splash of an app to a page that isn't on the TV. The logo fades out and comes a
 * little closer, and the page comes closer too while it appears.
 */
export async function reveal(logo: Element | null | undefined, update: () => Promise<void>) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (busy || !document.startViewTransition || still) return update();
  busy = true;
  const html = document.documentElement;
  html.dataset.tvReveal = "";
  logo?.setAttribute("data-zoom-logo", "");
  try {
    await document.startViewTransition(update).finished;
  } finally {
    delete html.dataset.tvReveal;
    busy = false;
  }
}
