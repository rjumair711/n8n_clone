// The "Featured on" row of the site footer: the directories RXJ is listed
// on, or applies to, that ask for a link back before they list a site for
// free. Their checkers look for the link in the page's HTML, so: no
// rel="nofollow", and keep each address and image as the directory gives it.

export type DirectoryBadge = {
  name: string;
  href: string;
  // The directory's own badge, at its own size. Without one, the row shows
  // the name as text (Launchtory only asks for a link).
  image?: { src: string; width: number; height: number };
  // launched.tools gives its badge as HTML, not as an image: the footer
  // draws it (LaunchedToolsBadge)
  markup?: "launched-tools";
};

// Five directories that run on the same software: same badge address and
// the same link to RXJ's page there
const launchSite = (name: string, id: string): DirectoryBadge => ({
  name,
  href: `https://${id}.com/projects/rxj?utm_source=badge`,
  image: {
    src: `https://${id}.com/${id}/images/badges/featured-on-dark.svg`,
    width: 150,
    height: 44,
  },
});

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
    name: "SaaSLineup",
    href: "https://saaslineup.com/product/rxj?ref=badge",
    image: { src: "https://saaslineup.com/badge/rxj.svg", width: 182, height: 46 },
  },
  {
    name: "ShipOrSleep",
    href: "https://shiporsleep.com/",
    image: {
      src: "https://shiporsleep.com/badges/listed-on-shiporsleep.svg",
      width: 190,
      height: 56,
    },
  },
  {
    name: "DailyPings",
    href: "https://dailypings.com/p/rxj",
    image: { src: "https://dailypings.com/badge.svg", width: 179, height: 32 },
  },
  {
    name: "launched.tools",
    href: "https://launched.tools/tools/rxj",
    markup: "launched-tools",
  },
  {
    // It looks for a link to this page, not to its homepage
    name: "Launchtory",
    href: "https://launchtory.com/projects/rxj-tau-vercel-app",
  },
  launchSite("Looking For Tools", "lookingfortools"),
  launchSite("GoLanz", "golanz"),
  launchSite("FindToolFor", "findtoolfor"),
  launchSite("Trusted Launches", "trustedlaunches"),
  launchSite("Verified Launches", "verifiedlaunches"),
  {
    name: "Turbo0",
    href: "https://turbo0.com/item/rxj",
    image: {
      src: "https://img.turbo0.com/badge-listed-dark.svg",
      width: 482,
      height: 161,
    },
  },
];
