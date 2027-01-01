import { createFileRoute } from "@tanstack/react-router";

/** The projects are on the TV now. These are the addresses that they had before. */
const moved: Record<string, string> = {
  "p/hackgwinnett-web": "hackgwinnett",
  "p/notion-cms-demo": "notion-cms",
};

export const Route = createFileRoute("/_redirects/projects/$")({
  beforeLoad: ({ params }) => {
    const app = moved[(params._splat ?? "").replace(/\/$/, "")];
    throw app
      ? Route.redirect({ to: "/portfolio/$app", params: { app }, statusCode: 301 })
      : Route.redirect({ to: "/portfolio", statusCode: 301 });
  },
});
