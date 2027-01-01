import {
  IconAtom2,
  IconBrain,
  IconBrandGithubFilled,
  IconBrandInstagram,
  IconBrandNotion,
  IconBrandYoutubeFilled,
  IconHistory,
  IconMailFilled,
  IconMicrophoneFilled,
  IconMoodCrazyHappy,
  IconStack2Filled,
  IconSwords,
} from "@tabler/icons-react";

export type Action = { label: string; href: string };

export type App = {
  id: string;
  name: string;
  /** One sentence. Shows in the top shelf, or under the app when it is in a lower row. */
  about: string;
  /** The front layer of the icon. It moves more than the background does. */
  icon: React.ReactNode;
  /** The back layer of the icon: any CSS `background`. */
  tile: string;
  /** The buttons. Without a `page`, the first one opens when you press the app. */
  actions: [Action, ...Action[]];
  /** Fills the top shelf and the app's page, in `public`. */
  art?: string;
  /** Small text above the name. */
  kind?: string;
  /** Gives the app a page of its own at /portfolio/<id>. It needs `art` too. */
  page?: {
    shots: { src: string; alt: string; caption: string }[];
    cards: { title: string; text: string; href?: string }[];
  };
};

export type FeaturedApp = App & Required<Pick<App, "art">>;
export type PageApp = FeaturedApp & Required<Pick<App, "page">>;

const toybox = "https://toybox.ethen.app";

/** The bottom row of the first screen. The top shelf shows the one that is on. */
export const featured: FeaturedApp[] = [
  {
    id: "sprocket",
    name: "Sprocket",
    about:
      "A studio for making apps, games, and websites in the browser, with blocks or code. Both are views of the same program.",
    icon: <img src="/assets/tv/sprocket-logo.svg" alt="" />,
    tile: "linear-gradient(160deg, #ffffff, #c9ced6)",
    art: "/assets/tv/sprocket.webp",
    actions: [
      { label: "Open Sprocket", href: "https://sprocket.ethen.net" },
      { label: "Go to the studio", href: "https://studio.sprocket.ethen.net" },
      { label: "Source code", href: "https://github.com/SprocketTeam/sprocket" },
    ],
    page: {
      shots: [
        {
          src: "/assets/tv/shots/sprocket-scene.webp",
          alt: "The Sprocket studio with a platform game's level on the left and the player's properties on the right",
          caption: "Build a scene, and change anything in the inspector",
        },
        {
          src: "/assets/tv/shots/sprocket-blocks.webp",
          alt: "Blocks that play a sound and hide a coin when the player touches it",
          caption: "A coin, in blocks",
        },
        {
          src: "/assets/tv/shots/sprocket-code.webp",
          alt: "The same coin as a TypeScript class",
          caption: "The same coin, in TypeScript",
        },
        {
          src: "/assets/tv/shots/sprocket-sprite.webp",
          alt: "A green alien in a space helmet, in the pixel editor",
          caption: "Draw the art without leaving",
        },
      ],
      cards: [
        {
          title: "Blocks or code",
          text: "Start with blocks, look at the TypeScript that they make, and edit either one.",
        },
        {
          title: "Academy",
          text: "Courses that teach you to make things with Sprocket.",
          href: "https://sprocket.ethen.net/academy",
        },
        {
          title: "Documentation",
          text: "How to use the studio, and how it was built.",
          href: "https://docs.sprocket.ethen.net",
        },
        {
          title: "Open source",
          text: "The code is under the MIT License, and the templates are CC0, so you can use them in anything.",
        },
      ],
    },
  },
  {
    id: "bogey",
    name: "Bogey",
    kind: "Open source",
    about:
      "A self-hostable, extensible competition platform for hackathons, programming contests, and anything else with entrants, deadlines, and judging.",
    icon: <span className="tv-word">bogey</span>,
    tile: "linear-gradient(0deg, #ca3500, #ee5821)",
    art: "/assets/tv/bogey.webp",
    actions: [
      { label: "See it on GitHub", href: "https://github.com/0xethen/bogey" },
      { label: "Get started", href: "https://github.com/0xethen/bogey/wiki/getting-started" },
    ],
    page: {
      shots: [
        {
          src: "/assets/tv/bogey.webp",
          alt: "A demo hackathon's home page with its schedule, an announcement, and details",
          caption: "What's open now, and what's next",
        },
        {
          src: "/assets/tv/shots/bogey-schedule.webp",
          alt: "The schedule in Manage, with every window as a bar on one timeline",
          caption: "Every window on one timeline",
        },
      ],
      cards: [
        {
          title: "One app for everyone",
          text: "Participants form teams and submit, judges score from a queue, staff check people in, and organizers run it all from Manage.",
        },
        {
          title: "Judging that suits the room",
          text: "A weighted rubric with blind judging, or pairwise comparison, peer rating, ranked ballots, and leaderboards as plugins.",
        },
        {
          title: "Contests, too",
          text: "ICPC, IOI, and code golf, CTFs with dynamic scoring, and machine-learning leaderboards.",
        },
        {
          title: "Make it yours",
          text: "Host it on your own domain, for one organization or many, and add formats and languages as plugins.",
        },
      ],
    },
  },
  {
    id: "hackgwinnett",
    name: "HackGwinnett",
    kind: "Website",
    about:
      "A new site and brand for HackGwinnett that makes it easier to find information and register for events.",
    icon: <span className="tv-word font-mono">[HG]</span>,
    tile: "radial-gradient(#1f6b3a 1px, transparent 1.5px) 0 0 / 9px 9px, #04160b",
    art: "/assets/tv/hackgwinnett.webp",
    actions: [
      { label: "Visit the site", href: "https://hgm.ethen.app" },
      { label: "Source code", href: "https://github.com/0xethen/hgm" },
    ],
    page: {
      shots: [
        {
          src: "/assets/tv/shots/hackgwinnett-after.webp",
          alt: "The new dark HackGwinnett site beside Lighthouse: performance 94, accessibility 91, best practices 100, SEO 92",
          caption: "After: 94 for performance in Lighthouse",
        },
        {
          src: "/assets/tv/shots/hackgwinnett-before.webp",
          alt: "The old green and white HackGwinnett site beside Lighthouse: performance 83, accessibility 95, best practices 96, SEO 91",
          caption: "Before: 83",
        },
      ],
      cards: [
        {
          title: "A full brand refresh",
          text: "I designed the new brand myself and released it with the site.",
        },
        {
          title: "The announcement",
          text: "Read about the new site on HackGwinnett.",
          href: "https://hgm.ethen.app/posts/new-website-announcement",
        },
        {
          title: "Look around",
          text: "You might even discover a very interactive code editor for a submission page... ;)",
        },
        {
          title: "Thank you",
          text: "To the rest of the team, for their support while I was working on this!",
        },
      ],
    },
  },
  {
    id: "toybox",
    name: "Toybox",
    kind: "Toys and tools",
    about: "Where I put my toys and trinkets. Train for The End, or turn your phones into mics.",
    icon: <span className="tv-word tv-blocky">toybox</span>,
    tile: "linear-gradient(#639d52 0 6%, #3c8527 6% 86%, #1d4d13 86%)",
    art: "/assets/tv/ethen.webp",
    actions: [
      { label: "Open Toybox", href: toybox },
      { label: "Record together", href: `${toybox}/record` },
    ],
    page: {
      shots: [
        {
          src: "/assets/tv/shots/toybox-train.webp",
          alt: "A live round of Training for The End",
          caption: "NFHEAT singing, courtesy of S. Akrong",
        },
      ],
      cards: [
        {
          title: "Training for The End",
          text: "Practice your aim on the Ender Dragon, then break the beds in time.",
          href: `${toybox}/train`,
        },
        {
          title: "Record",
          text: "Everyone joins on their own phone, and you get one synced track from each.",
          href: `${toybox}/record`,
        },
        {
          title: "Looks like a game",
          text: "New toys use Ore UI, the design system of Minecraft: Bedrock Edition.",
        },
      ],
    },
  },
  {
    id: "youtube",
    name: "YouTube",
    kind: "@0xethen",
    about: "A computer and an unhealthy obsession with software.",
    icon: <IconBrandYoutubeFilled />,
    tile: "linear-gradient(160deg, #ff3b3b, #c4001d)",
    art: "/assets/tv/youtube.webp",
    actions: [
      { label: "Go to the channel", href: "https://www.youtube.com/@0xethen" },
      { label: "Subscribe", href: "https://www.youtube.com/@0xethen?sub_confirmation=1" },
    ],
  },
];

export const shelves: { id: string; title: string; apps: App[] }[] = [
  {
    id: "toys",
    title: "Toybox Apps",
    apps: [
      {
        id: "train",
        name: "Training for The End",
        about: "An aim trainer for beating the Ender Dragon, alone or in a live room.",
        icon: <IconSwords />,
        tile: "radial-gradient(circle at 50% 20%, #7c5aa6, #1c1030 70%)",
        actions: [{ label: "Play", href: `${toybox}/train` }],
      },
      {
        id: "record",
        name: "Record",
        about: "Use everyone's phones as microphones, and get one synced track from each.",
        icon: <IconMicrophoneFilled />,
        tile: "linear-gradient(160deg, #e5484d, #7a1216)",
        actions: [{ label: "Open", href: `${toybox}/record` }],
      },
      {
        id: "explore-a-stack",
        name: "Explore-A-Stack",
        about: "A full-stack app with parts missing. You fix it one layer at a time.",
        icon: <IconStack2Filled />,
        tile: "linear-gradient(160deg, #35b06a, #0d4a2b)",
        actions: [{ label: "Open", href: `${toybox}/toys/explore-a-stack/` }],
      },
      {
        id: "physicslab",
        name: "Physics Lab",
        about: "An inclined plane that you can experiment with.",
        icon: <IconAtom2 />,
        tile: "linear-gradient(160deg, #4b8dff, #12327a)",
        actions: [{ label: "Open", href: `${toybox}/htmlbox/physicslab.html` }],
      },
      {
        id: "tm-batch-eval",
        name: "Batch Evaluator",
        about: "Test a Teachable Machine model on a whole batch of images.",
        icon: <IconBrain />,
        tile: "linear-gradient(160deg, #f5a524, #8a4b00)",
        actions: [{ label: "Open", href: `${toybox}/htmlbox/tm-batch-eval.html` }],
      },
      {
        id: "laugh",
        name: "Laugh Timer",
        about: "It laughs at the time you set.",
        icon: <IconMoodCrazyHappy />,
        tile: "linear-gradient(160deg, #ffd84d, #c98a00)",
        actions: [{ label: "Open", href: `${toybox}/htmlbox/laugh.html` }],
      },
    ],
  },
  {
    id: "more",
    title: "More from ethen",
    apps: [
      {
        id: "notion-cms",
        name: "Notion CMS",
        about: "A site that makes and caches its pages from a Notion workspace.",
        icon: <IconBrandNotion />,
        tile: "linear-gradient(160deg, #8d8d93, #3a3a3c)",
        actions: [{ label: "Open the demo", href: "https://stuco.cyberaspectyt.workers.dev" }],
        kind: "Demo",
        art: "/assets/tv/notion-cms.webp",
        page: {
          shots: [
            {
              src: "/assets/tv/notion-cms.webp",
              alt: "The GSMST Student Council site, with the school in the background",
              caption: "The demo: a student council site",
            },
          ],
          cards: [
            {
              title: "Notion is the editor",
              text: "The pages come from a Notion workspace. The site makes them and keeps a cached copy.",
            },
          ],
        },
      },
      {
        id: "contact",
        name: "Contact",
        about: "Send me a message.",
        icon: <IconMailFilled />,
        tile: "linear-gradient(#5ac8fa, #0a6cff)",
        actions: [{ label: "Open", href: "/contact" }],
      },
      {
        id: "github",
        name: "GitHub",
        about: "@0xethen",
        icon: <IconBrandGithubFilled />,
        tile: "linear-gradient(160deg, #3b4048, #0d1117)",
        actions: [{ label: "Open", href: "https://github.com/0xethen" }],
      },
      {
        id: "instagram",
        name: "Instagram",
        about: "@ethentseggai",
        icon: <IconBrandInstagram />,
        tile: "linear-gradient(35deg, #feda75, #fa7e1e 25%, #d62976 55%, #962fbf 80%, #4f5bd5)",
        actions: [{ label: "Open", href: "https://instagram.com/ethentseggai" }],
      },
      {
        id: "old",
        name: "Archive",
        about: "The previous version of ethen.app, made with Svelte.",
        icon: <IconHistory />,
        tile: "linear-gradient(160deg, #fbbf24, #92610a)",
        actions: [{ label: "Open", href: "https://old.ethen.app" }],
      },
    ],
  },
];

const apps: App[] = [...featured, ...shelves.flatMap((shelf) => shelf.apps)];

export const findApp = (id: string) => apps.find((app) => app.id === id);

const hasPage = (app: App): app is PageApp => Boolean(app.page && app.art);
export const pages = apps.filter(hasPage);

/** Where pressing the app goes: its own page, or straight into it. */
export const appHref = (app: App) => (hasPage(app) ? `/portfolio/${app.id}` : app.actions[0].href);
