// @vega-provider xhamster
// @vega-version 1.0.3
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// providers/xhamster/catalog.ts
var catalog_exports = {};
__export(catalog_exports, {
  catalog: () => catalog,
  genres: () => genres
});
module.exports = __toCommonJS(catalog_exports);

// providers/categories.config.json
var categories_config_default = {
  categories: [
    {
      filter: "homepage",
      mode: "random_feed",
      rule34Tags: [],
      title: "Homepage",
      xvideosQueries: []
    },
    {
      filter: "family",
      mode: "keep_existing",
      rule34Tags: [
        "family",
        "stepfamily",
        "step_family"
      ],
      title: "Family",
      xvideosQueries: [
        "family",
        "stepfamily",
        "step+family"
      ]
    },
    {
      filter: "incest",
      mode: "multi_query",
      rule34Tags: [
        "incest",
        "family",
        "taboo"
      ],
      title: "Incest",
      xvideosQueries: [
        "taboo",
        "stepfamily",
        "taboo+family"
      ]
    },
    {
      filter: "rel_sister",
      mode: "multi_query",
      rule34Tags: [
        "sister",
        "stepsister",
        "cousin",
        "sis",
        "stepsis",
        "older_sister",
        "younger_sister",
        "twin_sister",
        "cousin_sister",
        "cousin_sis",
        "step_sister",
        "sisters",
        "stepsisters",
        "cousins",
        "sister-in-law",
        "step_sister_in_law"
      ],
      title: "Sister",
      xvideosQueries: [
        "sister",
        "stepsister",
        "cousin",
        "stepsis",
        "sis",
        "big+sister",
        "little+sister",
        "twin+sister",
        "cousin+sis",
        "cousin+sister",
        "cousin+stepsis",
        "cousin+step+sister",
        "step+sister",
        "sisters",
        "stepsisters",
        "cousins",
        "sister+in+law",
        "step+sister+in+law"
      ]
    },
    {
      filter: "rel_brother",
      mode: "multi_query",
      rule34Tags: [
        "brother",
        "stepbrother",
        "cousin_brother",
        "bro",
        "stepbro",
        "older_brother",
        "younger_brother",
        "cousin_bro",
        "step_brother",
        "brother-in-law",
        "brothers",
        "stepbrothers"
      ],
      title: "Brother",
      xvideosQueries: [
        "brother",
        "stepbrother",
        "cousin+brother",
        "stepbro",
        "bro",
        "big+brother",
        "younger+brother",
        "cousin+bro",
        "cousin+stepbrother",
        "step+brother",
        "brother+in+law",
        "brothers",
        "stepbrothers"
      ]
    },
    {
      filter: "rel_mom",
      mode: "multi_query",
      rule34Tags: [
        "mother",
        "mom",
        "stepmother",
        "stepmom",
        "mommy",
        "mother_and_son",
        "cousin_mom",
        "cousin_mother",
        "step_mother",
        "step_mom",
        "mother-in-law",
        "moms",
        "mothers",
        "stepmoms",
        "stepmothers"
      ],
      title: "Mom",
      xvideosQueries: [
        "mom",
        "mother",
        "stepmom",
        "stepmother",
        "mommy",
        "mama",
        "cousin+mom",
        "cousin+mother",
        "step+mother",
        "step+mom",
        "mother+in+law",
        "moms",
        "mothers",
        "stepmoms",
        "stepmothers",
        "maa"
      ]
    },
    {
      filter: "rel_daughter",
      mode: "multi_query",
      rule34Tags: [
        "daughter",
        "stepdaughter",
        "father_and_daughter",
        "mother_and_daughter",
        "cousin_daughter",
        "step_daughter",
        "daughter-in-law",
        "in_laws",
        "in_law",
        "daughters",
        "stepdaughters",
        "granddaughter",
        "granddaughters"
      ],
      title: "Daughter",
      xvideosQueries: [
        "daughter",
        "stepdaughter",
        "daddy+daughter",
        "cousin+daughter",
        "step+daughter",
        "daughter+in+law",
        "in+laws",
        "in+law",
        "daughters",
        "stepdaughters",
        "granddaughter",
        "granddaughters"
      ]
    },
    {
      filter: "rel_father",
      mode: "multi_query",
      rule34Tags: [
        "father",
        "dad",
        "stepfather",
        "stepdad",
        "daddy",
        "cousin_dad",
        "cousin_father",
        "step_father",
        "father-in-law",
        "fathers",
        "stepfathers",
        "papa"
      ],
      title: "Father",
      xvideosQueries: [
        "father",
        "dad",
        "stepdad",
        "stepfather",
        "daddy",
        "cousin+dad",
        "cousin+father",
        "step+father",
        "father+in+law",
        "fathers",
        "stepfathers",
        "papa",
        "paa"
      ]
    },
    {
      filter: "rel_aunt",
      mode: "multi_query",
      rule34Tags: [
        "aunt",
        "auntie",
        "aunty",
        "stepaunt",
        "aunt_and_nephew",
        "cousin_aunt",
        "cousin_auntie",
        "step_aunt",
        "aunts"
      ],
      title: "Aunt",
      xvideosQueries: [
        "aunt",
        "auntie",
        "aunty",
        "stepaunt",
        "cousin+aunt",
        "cousin+auntie",
        "step+aunt",
        "aunts",
        "stepaunts"
      ]
    },
    {
      filter: "rel_grandma",
      mode: "multi_query",
      rule34Tags: [
        "grandma",
        "grandmother",
        "granny",
        "grand_mother",
        "grannies",
        "grandmothers",
        "grandmas",
        "step_grandma"
      ],
      title: "Grandma",
      xvideosQueries: [
        "grandma",
        "grandmother",
        "granny",
        "grand+mother",
        "grannies",
        "grandmama",
        "grandmothers",
        "grandmas",
        "step+grandma"
      ]
    },
    {
      filter: "rel_grandpa",
      mode: "multi_query",
      rule34Tags: [
        "grandpa",
        "grandfather",
        "grand_father",
        "grandpas",
        "grandfathers",
        "step_grandpa"
      ],
      title: "Grandpa",
      xvideosQueries: [
        "grandpa",
        "grandfather",
        "grand+father",
        "grandad",
        "grandpapa",
        "grandpas",
        "grandfathers",
        "step+grandpa"
      ]
    },
    {
      filter: "rel_son",
      mode: "multi_query",
      rule34Tags: [
        "son",
        "stepson",
        "step_son",
        "sons",
        "stepsons",
        "grandson",
        "grandsons"
      ],
      title: "Son",
      xvideosQueries: [
        "son",
        "stepson",
        "step+son",
        "sons",
        "stepsons",
        "grandson",
        "grandsons"
      ]
    },
    {
      filter: "rel_other",
      mode: "multi_query",
      rule34Tags: [
        "uncle",
        "niece",
        "nephew",
        "uncles",
        "nieces",
        "nephews",
        "step_uncle",
        "step_nephew",
        "step_niece"
      ],
      title: "Other",
      xvideosQueries: [
        "uncle",
        "niece",
        "nephew",
        "uncles",
        "nieces",
        "nephews",
        "step+uncle",
        "step+nephew",
        "step+niece",
        "grandparent"
      ]
    }
  ]
};

// providers/xhamster/catalog.ts
var RELATION_CATEGORIES = categories_config_default.categories.filter((c) => c.filter !== "homepage").map((c) => ({ title: c.title, filter: c.filter }));
var catalog = [
  { title: "Homepage", filter: "homepage" },
  // Account feed — only returns videos when the session cookie is valid.
  // Guest (no cookie / dead cookie) returns an empty list, so this is the
  // visible login test: if it has videos, the cookie is working.
  { title: "My Subscriptions", filter: "/my/subscriptions" },
  { title: "Premium Videos", filter: "/categories/premium" },
  ...RELATION_CATEGORIES,
  { title: "Best Videos", filter: "/best" },
  { title: "Best Today", filter: "/best/daily" },
  { title: "Best This Week", filter: "/best/weekly" },
  { title: "Best This Month", filter: "/best/monthly" },
  { title: "Newest Videos", filter: "/newest" },
  { title: "Most Viewed", filter: "/most-viewed" },
  { title: "3D Videos", filter: "/categories/3d" },
  { title: "Amateur", filter: "/categories/amateur" },
  { title: "Anal", filter: "/categories/anal" },
  { title: "Asian", filter: "/categories/asian" },
  { title: "BBW", filter: "/categories/bbw" },
  { title: "Big Ass", filter: "/categories/big-ass" },
  { title: "Big Tits", filter: "/categories/big-tits" },
  { title: "Blonde", filter: "/categories/blonde" },
  { title: "Blowjob", filter: "/categories/blowjob" },
  { title: "Brunette", filter: "/categories/brunette" },
  { title: "BDSM", filter: "/categories/bdsm" },
  { title: "Cartoon", filter: "/categories/cartoon" },
  { title: "Cosplay", filter: "/categories/cosplay" },
  { title: "Couple", filter: "/categories/couple" },
  { title: "Creampie", filter: "/categories/creampie" },
  { title: "Cumshot", filter: "/categories/cumshot" },
  { title: "Deep Throat", filter: "/categories/deep-throat" },
  { title: "Ebony", filter: "/categories/black" },
  { title: "Facial", filter: "/categories/facial" },
  { title: "Gangbang", filter: "/categories/gangbang" },
  { title: "Group Sex", filter: "/categories/group-sex" },
  { title: "Hardcore", filter: "/categories/hardcore" },
  { title: "Hentai", filter: "/categories/hentai" },
  { title: "Homemade", filter: "/categories/homemade" },
  { title: "Interracial", filter: "/categories/interracial" },
  { title: "Japanese", filter: "/categories/jav" },
  { title: "Latina", filter: "/categories/latina" },
  { title: "Lesbian", filter: "/categories/lesbian" },
  { title: "MILF", filter: "/categories/milf" },
  { title: "Massage", filter: "/categories/massage" },
  { title: "Mature", filter: "/categories/mature" },
  { title: "Orgy", filter: "/categories/orgy" },
  { title: "POV", filter: "/categories/pov" },
  { title: "Public Sex", filter: "/categories/public-sex" },
  { title: "Rough Sex", filter: "/categories/rough-sex" },
  { title: "Solo", filter: "/categories/solo" },
  { title: "Teen (18+)", filter: "/categories/18-year-old" },
  { title: "Threesome", filter: "/categories/threesome" },
  { title: "Vintage", filter: "/categories/vintage" },
  { title: "Voyeur", filter: "/categories/voyeur" },
  { title: "Webcam", filter: "/categories/webcam" }
];
var genres = [
  { title: "3D", filter: "/categories/3d" },
  { title: "Amateur", filter: "/categories/amateur" },
  { title: "Anal", filter: "/categories/anal" },
  { title: "Asian", filter: "/categories/asian" },
  { title: "BBW", filter: "/categories/bbw" },
  { title: "Big Tits", filter: "/categories/big-tits" },
  { title: "Blowjob", filter: "/categories/blowjob" },
  { title: "BDSM", filter: "/categories/bdsm" },
  { title: "Creampie", filter: "/categories/creampie" },
  { title: "Ebony", filter: "/categories/black" },
  { title: "Gangbang", filter: "/categories/gangbang" },
  { title: "Hardcore", filter: "/categories/hardcore" },
  { title: "Hentai", filter: "/categories/hentai" },
  { title: "Homemade", filter: "/categories/homemade" },
  { title: "Japanese", filter: "/categories/jav" },
  { title: "Latina", filter: "/categories/latina" },
  { title: "Lesbian", filter: "/categories/lesbian" },
  { title: "MILF", filter: "/categories/milf" },
  { title: "POV", filter: "/categories/pov" },
  { title: "Teen (18+)", filter: "/categories/18-year-old" },
  { title: "Threesome", filter: "/categories/threesome" },
  { title: "Voyeur", filter: "/categories/voyeur" }
];
