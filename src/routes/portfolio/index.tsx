import { createFileRoute } from "@tanstack/react-router";
import { IconArrowUpRight } from "@tabler/icons-react";
import { useRef, useState } from "react";

import { appHref, featured, shelves } from "./-tv/apps.tsx";
import { Row, Screen, TvLink } from "./-tv/items.tsx";

export const Route = createFileRoute("/portfolio/")({
  head: () => ({
    meta: [
      { title: "ethen.app" },
      { name: "description", content: "Ethen's apps, projects, toys, and videos, on a TV." },
    ],
  }),
  component: Home,
});

function Home() {
  const [shown, setShown] = useState(featured[0]);

  const swipe = useSwipe((step) => {
    setShown((app) => {
      const next = (featured.indexOf(app) + step + featured.length) % featured.length;
      return featured[next];
    });
  });
  const buttons = [
    ...(appHref(shown).startsWith("/portfolio/") ? [{ label: "About", href: appHref(shown) }] : []),
    ...shown.actions,
  ];

  return (
    <Screen
      id="home"
      initial={featured[0].id}
      onItem={(id, row) => {
        const app = row === "apps" && featured.find((a) => a.id === id);
        if (app) setShown(app);
      }}
    >
      <h1 className="sr-only">ethen.app</h1>

      <section className="tv-home" data-section>
        <div className="tv-art" aria-hidden="true">
          {featured.map((app, i) => (
            <img
              key={app.id}
              src={app.art}
              alt=""
              data-shown={app === shown || undefined}
              loading={i === 0 ? "eager" : "lazy"}
              draggable={false}
            />
          ))}
        </div>

        <div className="tv-shelf" {...swipe}>
          <div key={shown.id} className="tv-shelf-in">
            {shown.kind && <p className="tv-kind">{shown.kind}</p>}
            <h2 className="tv-title">{shown.name}</h2>
            <p className="tv-about">{shown.about}</p>
            <div
              className="tv-actions"
              data-row="actions"
              data-from-above="action-0"
              data-from-below="action-0"
            >
              {buttons.map((action, i) => (
                <TvLink
                  key={action.href}
                  id={`action-${i}`}
                  app={shown}
                  href={action.href}
                  className="tv-button"
                >
                  {action.label}
                  {!action.href.startsWith("/") && <IconArrowUpRight aria-hidden="true" />}
                </TvLink>
              ))}
            </div>
          </div>
          <div className="tv-dots" aria-hidden="true">
            {featured.map((app) => (
              <i key={app.id} data-shown={app === shown || undefined} />
            ))}
          </div>
        </div>

        <div className="tv-dock">
          <Row id="apps" label="Featured apps" apps={featured} fromAbove={shown.id} />
        </div>
      </section>

      {shelves.map((shelf) => (
        <section key={shelf.id} className="tv-section" data-section>
          <h2>{shelf.title}</h2>
          <Row id={shelf.id} label={shelf.title} apps={shelf.apps} about />
        </section>
      ))}
    </Screen>
  );
}

/** On a touch screen, swiping the top shelf goes through the featured apps. */
function useSwipe(go: (step: 1 | -1) => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart: (e: React.TouchEvent) => {
      start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    },
    onTouchEnd: (e: React.TouchEvent) => {
      if (!start.current) return;
      const x = e.changedTouches[0].clientX - start.current.x;
      const y = e.changedTouches[0].clientY - start.current.y;
      start.current = null;
      if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y)) go(x < 0 ? 1 : -1);
    },
  };
}
