import { createFileRoute, notFound } from "@tanstack/react-router";

const redirects: Record<string, string> = {
  fullstack:
    "https://stackblitz.com/github/hackgwinnett/workshops/tree/main/events/hackathon/hg6/fullstack-development",
  fullstackcs:
    "https://codesandbox.io/p/devbox/github/hackgwinnett/workshops/main/events/hackathon/hg6/fullstack-development",
  fullstackgh:
    "https://github.com/hackgwinnett/workshops/tree/main/events/hackathon/hg6/fullstack-development",
  fstacka:
    "https://docs.google.com/forms/d/e/1FAIpQLSdrubCasclDRKro5imylsB1zlUW6cKrwQWAvjZpbHG0Bb9tzg/viewform",
  nsbea:
    "/withGCPS/https://docs.google.com/forms/d/e/1FAIpQLSfA5C7ks0cOOiVBo37Aw2V2Kc9vAZiGCfDZac_D9m7C80-F4Q/viewform",
  templatesforsmash: "https://drive.google.com/drive/folders/1yGoOBwB9W9oxlbWyGUETLzPZYORvt0_b", // TODO: on rewind page add official credit with link to twitter.com/templatesforsmash and this folder
  heat: "/randomheat",
  record: "https://toybox.ethen.app/record",
};

const to = (href: string) => {
  return href.startsWith("/") ? { to: href } : { href };
};

export const Route = createFileRoute("/_redirects/r/$slug")({
  head: () => ({
    meta: [
      {
        title: "Redirecting...",
      },
      // {
      //   name: "description",
      //   content: "Redirecting...",
      // },
    ],
  }),
  loader: ({ params }) => {
    const { slug } = params;

    if (!slug) return Route.redirect({ to: "/" });
    if (redirects[slug]) return Route.redirect(to(redirects[slug]));

    throw notFound();
  },
});
