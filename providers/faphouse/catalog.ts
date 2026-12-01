import config from "../categories.config.json";

const RELATION_CATEGORIES = config.categories
  .filter((c) => c.filter !== "homepage")
  .map((c) => ({ title: c.title, filter: c.filter }));

export const catalog = [
  { title: "Trending", filter: "trending" },
  ...RELATION_CATEGORIES,
  { title: "Best Rated", filter: "/best" },
  { title: "Latest Videos", filter: "/videos?sort=recent" },
  { title: "3D Videos", filter: "/c/3d/videos" },
  { title: "VR Videos", filter: "/vr" },
  { title: "Ultra HD / 4K", filter: "/ultra" },
  { title: "Amateur", filter: "/c/amateur/videos" },
  { title: "Anal", filter: "/c/anal/videos" },
  { title: "Big Tits", filter: "/c/big-tits/videos" },
  { title: "Big Ass", filter: "/c/big-ass/videos" },
  { title: "MILF", filter: "/c/milf/videos" },
  { title: "POV", filter: "/c/pov/videos" },
  { title: "Teen (18+)", filter: "/c/18-year-old/videos" },
  { title: "Japanese", filter: "/c/japanese/videos" },
  { title: "Threesome", filter: "/c/threesome/videos" },
  { title: "Blowjob", filter: "/c/blowjob/videos" },
  { title: "Creampie", filter: "/c/creampie/videos" },
  { title: "Lesbian", filter: "/c/lesbian/videos" },
  { title: "Masturbation", filter: "/c/masturbation/videos" },
  { title: "Cosplay", filter: "/c/cosplay/videos" },
  { title: "Anime / Cartoon", filter: "/c/cartoon/videos" },
  { title: "AI Enhanced", filter: "/c/ai-enhanced/videos" },
];

export const genres = [
  { title: "3D Animation", filter: "/c/3d/videos" },
  { title: "VR", filter: "/vr" },
  { title: "Ultra HD", filter: "/ultra" },
  { title: "Amateur", filter: "/c/amateur/videos" },
  { title: "Anal", filter: "/c/anal/videos" },
  { title: "Big Tits", filter: "/c/big-tits/videos" },
  { title: "Big Ass", filter: "/c/big-ass/videos" },
  { title: "MILF", filter: "/c/milf/videos" },
  { title: "POV", filter: "/c/pov/videos" },
  { title: "Japanese", filter: "/c/japanese/videos" },
  { title: "Creampie", filter: "/c/creampie/videos" },
  { title: "Lesbian", filter: "/c/lesbian/videos" },
  { title: "Cosplay", filter: "/c/cosplay/videos" },
  { title: "Anime", filter: "/c/cartoon/videos" },
];
