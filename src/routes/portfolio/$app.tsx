import { createFileRoute, notFound } from "@tanstack/react-router";
import { IconArrowUpRight, IconChevronLeft } from "@tabler/icons-react";

import { findApp, pages, type PageApp } from "./-tv/apps.tsx";
import { useTv } from "./-tv/device.tsx";
import { Row, Screen, TvLink } from "./-tv/items.tsx";

const findPage = (id: string) => pages.find((page) => page.id === id);

export const Route = createFileRoute("/portfolio/$app")({
  // The app itself has components in it, and those can't go from the server to the browser.
  beforeLoad: ({ params }) => {
    if (findPage(params.app)) return;
    // An app without a page is still on the home screen.
    if (findApp(params.app)) throw Route.redirect({ to: "/portfolio" });
    throw notFound();
  },
  head: ({ params }) => {
    const app = findPage(params.app);
    if (!app) return {};
    return {
      meta: [
        { title: `${app.name} / ethen.app` },
        { name: "description", content: app.about },
        { property: "og:title", content: app.name },
        { property: "og:description", content: app.about },
        { property: "og:image", content: `https://www.ethen.app${app.art}` },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: AppPage,
});

function AppPage() {
  const { app: id } = Route.useParams();
  const app = findPage(id);
  return app && <Page key={id} app={app} />;
}

function Page({ app }: { app: PageApp }) {
  const { back, view } = useTv();
  return (
    <Screen id={app.id} initial="action-0" className="tv-page">
      <section className="tv-page-top" data-section>
        <div className="tv-page-art" aria-hidden="true">
          <img src={app.art} alt="" draggable={false} />
        </div>
        <div className="tv-page-back" data-row="top">
          <button type="button" data-tv="back" className="tv-item tv-button" onClick={back}>
            <IconChevronLeft aria-hidden="true" />
            Back
            <kbd aria-hidden="true">`</kbd>
          </button>
        </div>
        <div className="tv-page-intro">
          <span className="tv-page-icon" style={{ background: app.tile }}>
            <span className="tv-icon-front">{app.icon}</span>
          </span>
          {app.kind && <p className="tv-kind">{app.kind}</p>}
          <h1 className="tv-title">{app.name}</h1>
          <p className="tv-about">{app.about}</p>
          <div className="tv-actions" data-row="actions" data-from-above="action-0">
            {app.actions.map((action, i) => (
              <TvLink
                key={action.href}
                id={`action-${i}`}
                app={app}
                href={action.href}
                className="tv-button"
              >
                {action.label}
                <IconArrowUpRight aria-hidden="true" />
              </TvLink>
            ))}
          </div>
        </div>
      </section>

      <section className="tv-section" data-section>
        <h2>Screenshots</h2>
        <div className="tv-row" data-row="shots" role="group" aria-label="Screenshots">
          {app.page.shots.map((shot, i) => (
            <button
              key={shot.src}
              type="button"
              data-tv={`shot-${i}`}
              className="tv-item tv-shot"
              onClick={(e) => view(shot, e.currentTarget)}
            >
              <span className="tv-shot-face" data-face>
                <img src={shot.src} alt={shot.alt} draggable={false} />
                <span className="tv-shine" />
              </span>
              <span className="tv-label">{shot.caption}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="tv-section" data-section>
        <h2>About</h2>
        <div className="tv-row" data-row="cards" role="group" aria-label="About">
          {app.page.cards.map((card, i) => {
            const inside = (
              <>
                <h3 className="tv-card-title">
                  {card.title}
                  {card.href && <IconArrowUpRight aria-hidden="true" />}
                </h3>
                <p>{card.text}</p>
              </>
            );
            return card.href ? (
              <TvLink
                key={card.title}
                id={`card-${i}`}
                app={app}
                href={card.href}
                className="tv-card"
              >
                {inside}
              </TvLink>
            ) : (
              // The remote stops here too, so that you can read it.
              <div key={card.title} data-tv={`card-${i}`} tabIndex={-1} className="tv-item tv-card">
                {inside}
              </div>
            );
          })}
        </div>
      </section>

      <section className="tv-section" data-section>
        <h2>More projects</h2>
        <Row id="more" label="More projects" apps={pages.filter((other) => other !== app)} about />
      </section>
    </Screen>
  );
}
