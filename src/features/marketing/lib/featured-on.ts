// The "Featured on" row of the site footer: the directories RXJ is listed
// on, or applies to, that ask for a link back before they list a site for
// free. Their checkers look for the link in the page's HTML, so: no
// rel="nofollow", and keep each address and image as the directory gives it.

export type DirectoryBadge = {
  name: string;
  href: string;
  // The directory's own badge, at its own size. Without one, the row shows
  // the name as text: the badge is only handed out after signing in
  // (Launchtory, launched.tools, ShipOrSleep), or its image is behind a bot
  // check and would show as broken (DailyPings).
  image?: { src: string; width: number; height: number };
};

export const DIRECTORY_BADGES: DirectoryBadge[] = [
  {
    name: "Twelve Tools",
    href: "https://twelve.tools",
    image: { src: "https://twelve.tools/badge0-dark.svg", width: 200, height: 54 },
  },
  {
    name: "Yo.directory",
    href: "https://yo.directory/",
    image: {
      src: "https://yo.directory/badges/yo-directory-featured-dark.svg",
      width: 550,
      height: 198,
    },
  },
  {
    // The page in the link exists once RXJ is submitted there
    name: "Launchpadly",
    href: "https://launchpadly.co/startup/rxj?ref=badge",
    image: {
      src: "https://launchpadly.co/embed/badges/startup/rxj.svg?variant=listed-on",
      width: 260,
      height: 48,
    },
  },
  {
    name: "SaaS Cubes",
    href: "https://saascubes.com",
    image: {
      src: "https://saascubes.com/images/badges/badge-dark.png",
      width: 350,
      height: 108,
    },
  },
  {
    name: "First Look",
    href: "https://firstlook.tools",
    image: { src: "https://firstlook.tools/badge/badge_dark.svg", width: 160, height: 44 },
  },
  {
    // The page in the link exists once RXJ is submitted there
    name: "SaaSLineup",
    href: "https://saaslineup.com/product/rxj?ref=badge",
    image: { src: "https://saaslineup.com/badge/rxj.svg", width: 182, height: 46 },
  },
  { name: "Launchtory", href: "https://launchtory.com" },
  { name: "launched.tools", href: "https://launched.tools" },
  { name: "ShipOrSleep", href: "https://shiporsleep.com" },
  { name: "DailyPings", href: "https://dailypings.com" },
];
