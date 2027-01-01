import { useLayoutEffect, useRef, type ReactNode } from "react";

import { cn } from "#/lib/utils";
import { appHref, type App } from "./apps.tsx";
import { useTv } from "./device.tsx";

/** One screen of the TV: the scroller, and the item that is on first. */
export function Screen({
  id,
  initial,
  className,
  onItem,
  children,
}: {
  id: string;
  initial: string;
  className?: string;
  /** An item turned on. */
  onItem?: (id: string, row: string) => void;
  children: ReactNode;
}) {
  const { remote, intro } = useTv();
  const ref = useRef<HTMLElement>(null);
  const itemRef = useRef(onItem);
  useLayoutEffect(() => {
    itemRef.current = onItem;
  });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onOn = (e: Event) => {
      const item = e.target as HTMLElement;
      const row = item.closest<HTMLElement>("[data-row]")?.dataset.row;
      itemRef.current?.(item.dataset.tv ?? "", row ?? "");
    };
    el.addEventListener("tv-on", onOn);
    remote.current?.arrive();
    return () => el.removeEventListener("tv-on", onOn);
  }, [remote, id]);

  return (
    <main
      ref={ref}
      className={cn("tv-screen", className)}
      data-screen={id}
      data-initial={initial}
      inert={intro === "on"}
    >
      {children}
    </main>
  );
}

/** A link that the remote can turn on. It zooms in, as the app that it belongs to. */
export function TvLink({
  id,
  app,
  href,
  className,
  children,
}: {
  id: string;
  app: App;
  href: string;
  className: string;
  children: ReactNode;
}) {
  const { open } = useTv();
  return (
    <a
      href={href}
      data-tv={id}
      className={cn("tv-item", className)}
      draggable={false}
      onClick={(e) => {
        // Cmd-click and the like still open a new tab.
        if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        void open(app, href, e.currentTarget);
      }}
    >
      {children}
    </a>
  );
}

export function Row({
  id,
  label,
  apps,
  about,
  fromAbove,
}: {
  id: string;
  label: string;
  apps: App[];
  /** Show each app's sentence under it while it is on. */
  about?: boolean;
  /** The app to turn on when the remote comes down into this row. */
  fromAbove?: string;
}) {
  return (
    <div
      className="tv-row"
      data-row={id}
      data-from-above={fromAbove}
      role="group"
      aria-label={label}
    >
      {apps.map((app) => (
        <TvLink key={app.id} id={app.id} app={app} href={appHref(app)} className="tv-app">
          <span className="tv-icon" data-face style={{ background: app.tile }}>
            <span className="tv-icon-front">{app.icon}</span>
            <span className="tv-shine" />
          </span>
          <span className="tv-label">{app.name}</span>
          {about && <span className="tv-caption">{app.about}</span>}
        </TvLink>
      ))}
    </div>
  );
}
