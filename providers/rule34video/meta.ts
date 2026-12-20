import { Info, ProviderContext } from "../types";
import { parsePartTitle, fetchSeriesParts, isExplicitSeriesTitle } from "../series";

const URLS_ENDPOINT =
  "https://raw.githubusercontent.com/Manimanjar/vega-providers/main/urls.json";
const DEFAULT_BASE_URL = "https://rule34video.com";
let memoryCache = { data: null as any, expiresAt: 0 };

async function getBase(kvStore: any, axios: any): Promise<string> {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const custom = await kvStore.get("baseUrlOverride");
      if (custom && typeof custom === "string" && custom.trim().length > 0) {
        const cleanCustom = custom.trim().replace(/\/+$/, "");
        if (cleanCustom !== DEFAULT_BASE_URL) {
          return cleanCustom;
        }
      }
    } catch (e) {}
  }

  const now = Date.now();
  if (memoryCache.data && now < memoryCache.expiresAt) {
    const cachedEntry = memoryCache.data["rule34video"];
    if (cachedEntry && cachedEntry.url) {
      return cachedEntry.url.replace(/\/+$/, "");
    }
  }

  if (kvStore && typeof kvStore.get === "function") {
    try {
      const cachedRaw = await kvStore.get("rule34video_baseUrlCacheV1");
      if (cachedRaw) {
        const cached = typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && cached.expiresAt > now) {
          return String(cached.url).replace(/\/+$/, "");
        }
      }
    } catch (e) {}
    try {
      const learned = await kvStore.get("rule34video_learnedDomain");
      if (learned && typeof learned === "string" && learned.startsWith("http")) {
        return learned.replace(/\/+$/, "");
      }
    } catch (e) {}
  }

  return DEFAULT_BASE_URL;
}

const R34_ALBUMS_KV_KEY = "r34_albums";

function r34AlbumKey(link: string): string {
  const s = String(link || "").trim();
  const m = s.match(/\/video\/(\d+)/);
  if (m) return "v:" + m[1];
  return s.replace(/\/+$/, "");
}

async function getStoredAlbum(kvStore: any, url: string, rawLink: string): Promise<any | null> {
  if (!kvStore || typeof kvStore.get !== "function") return null;
  try {
    const raw = await kvStore.get(R34_ALBUMS_KV_KEY);
    if (!raw) return null;
    const map = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!map || typeof map !== "object") return null;
    const entry = map[r34AlbumKey(url)] || map[r34AlbumKey(rawLink)];
    if (entry && Array.isArray(entry.items) && entry.items.length >= 2) {
      return entry;
    }
  } catch (e) {}
  return null;
}

export const getMeta = async function ({
  link,
  signal,
  providerContext,
}: {
  link: string;
  signal?: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Info> {
  const { axios, cheerio, commonHeaders, kvStore } = providerContext || ({} as any);
  if (!axios || !cheerio || !link) {
    return { title: "Rule34Video", type: "movie", linkList: [] };
  }
  const baseUrl = await getBase(kvStore, axios);
  const url = link.startsWith("http")
    ? link
    : `${baseUrl}${link.startsWith("/") ? "" : "/"}${link}`;

  const storedAlbum = await getStoredAlbum(kvStore, url, link);
  if (storedAlbum) {
    const label =
      storedAlbum.label ||
      (storedAlbum.albumType === "compilation"
        ? "Compilation"
        : storedAlbum.albumType === "collection"
        ? "Collection"
        : "Videos");
    const firstImage = storedAlbum.image || `${baseUrl}/apple-touch-icon.png`;
    return {
      title: storedAlbum.title || label,
      synopsis: `${label} album — ${storedAlbum.items.length} videos.`,
      image: firstImage,
      poster: firstImage,
      imdbId: "",
      type: "series",
      tags: [],
      rating: "8.5/10",
      linkList: [
        {
          title: label,
          directLinks: storedAlbum.items.map((item: any) => ({
            title: item.title,
            link: item.link,
            type: "movie",
          })),
        },
      ],
    };
  }

  try {
    const res = await axios.get(url, {
      headers: {
        ...commonHeaders,
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Referer: baseUrl + "/",
      },
      signal,
      timeout: 12000,
      maxRedirects: 5,
    });

    const html = res.data;
    const $ = cheerio.load(html);

    if (url.includes("/tags/") || url.includes("/categories/")) {
      const directLinks: { title: string; link: string; type: "movie" }[] = [];
      $(".item.thumb, [data-video-card-id]").each((_, element) => {
        const $el = $(element);
        const linkEl = $el.find("a.th, a[href*='/video/']").first();
        const rawHref = linkEl.attr("href") || "";
        const rawTitle =
          linkEl.attr("title") ||
          $el.find("img.thumb").attr("alt") ||
          linkEl.text().trim();

        if (rawHref && rawTitle) {
          const abs = rawHref.startsWith("http")
            ? rawHref
            : `${baseUrl}${rawHref.startsWith("/") ? "" : "/"}${rawHref}`;
          directLinks.push({
            title: rawTitle,
            link: abs,
            type: "movie",
          });
        }
      });

      const tagTitle =
        $("h1").first().text().trim() ||
        $("title").text().replace(/- Rule34Video/i, "").trim() ||
        "Tag Playlist";

      const rawFirst = $(".item.thumb img").first();
      const rawFirstSrc = rawFirst.attr("data-rd-src") || rawFirst.attr("src") || "";
      const firstImage = rawFirstSrc
        ? (rawFirstSrc.includes("/contents/videos_screenshots/")
            ? rawFirstSrc.replace(/\/\d+x\d+\/\d+\.jpg$/i, "/preview.jpg")
            : rawFirstSrc)
        : `${baseUrl}/apple-touch-icon.png`;

      return {
        title: tagTitle,
        synopsis: `Watch ${tagTitle} videos on Rule34Video.`,
        image: firstImage,
        poster: firstImage,
        imdbId: "",
        type: "series",
        tags: [],
        cast: [],
        rating: "8.5/10",
        linkList: [
          {
            title: "Videos",
            directLinks: directLinks.length > 0 ? directLinks : [{ title: tagTitle, link: url, type: "movie" }],
          },
        ],
      };
    }

    const title =
      $("h1").first().text().trim() ||
      $("meta[property='og:title']").attr("content") ||
      $("title").text().replace(/- Rule34Video/i, "").trim() ||
      "Video";

    // The video's own poster is the JSON-LD thumbnailUrl
    // (contents/videos_screenshots/<bucket>/<id>/preview.jpg, where
    // bucket = floor(id / 1000) * 1000).
    var thumbMatch = html.match(/"thumbnailUrl"\s*:\s*"([^"]+)"/i);
    var image = (thumbMatch && thumbMatch[1]) || "";
    if (image && image.includes("/contents/videos_screenshots/")) {
      image = image.replace(/\/\d+x\d+\/\d+\.jpg$/i, "/preview.jpg");
    }
    if (!image) {
      var idMatch = url.match(/\/video\/(\d+)/);
      if (idMatch) {
        var vid = parseInt(idMatch[1], 10);
        var bucket = Math.floor(vid / 1000) * 1000;
        image = baseUrl + "/contents/videos_screenshots/" + bucket + "/" + vid + "/preview.jpg";
      }
    }

    const is4k = html.includes("2160p") || html.includes("4k") || html.includes("_4k");
    const is1080p = html.includes("1080p");
    const quality = is4k ? "2160p" : (is1080p ? "1080p" : "720p");

    // The video's own tags live in .vp-tags (tag_vote_chip links).
    // The old code returned no tags at all, so the detail screen
    // showed no tags and "No synopsis available".
    const tags: string[] = [];
    $('.vp-tags a[href*="/tags/"]').each((_, el) => {
      const tagText = $(el).text().trim();
      if (tagText && tagText !== "Tags" && !tags.includes(tagText)) {
        tags.push(tagText);
      }
    });

    // Duration is in the page's JSON-LD as ISO 8601, e.g. PT0H58M54S.
    // (The .time elements on the page belong to related videos.)
    let duration = "";
    const durMatch = html.match(
      /"duration":\s*"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?"/i
    );
    if (durMatch) {
      const h = parseInt(durMatch[1] || "0", 10);
      const m = parseInt(durMatch[2] || "0", 10);
      const s = parseInt(durMatch[3] || "0", 10);
      duration =
        h > 0
          ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
          : `${m}:${String(s).padStart(2, "0")}`;
    }

    const synopsisParts = [
      `${title}${duration ? ` — ${duration}` : ""} • ${quality}.`,
    ];
    if (tags.length > 0) {
      synopsisParts.push(`Tags: ${tags.join(", ")}.`);
    }
    const synopsis = synopsisParts.join(" ");

    // Parts grouping: if this video is a numbered part of a series,
    // the detail becomes the series page — the first part's thumbnail
    // and every part listed below in order, like chapters in the
    // comics app. A failed search, or fewer than 2 parts, falls
    // through to the single video below — grouping can never hide a
    // video. (Only numbered parts expand here; a named part opened
    // directly still plays fine, and it appears in the parts list
    // when any numbered part of its series is opened.)
    var parsed = parsePartTitle(title);
    if (parsed && parsed.partNum != null && isExplicitSeriesTitle(title)) {
      var seriesParts: any[] = [];
      try {
        seriesParts = await Promise.race([
          fetchSeriesParts({
            axios: axios,
            cheerio: cheerio,
            baseUrl: baseUrl,
            site: "rule34video",
            baseTitle: parsed.base,
            commonHeaders: commonHeaders,
          }),
          new Promise<any[]>((resolve) => setTimeout(() => resolve([]), 1500)),
        ]);
      } catch (e) {
        seriesParts = [];
      }
      if (seriesParts.length >= 2) {
        var firstImage = (seriesParts[0] && seriesParts[0].image) || image;
        var seriesSynopsisParts = [
          parsed.base + " — " + seriesParts.length + " parts • " + quality + ".",
        ];
        if (tags.length > 0) {
          seriesSynopsisParts.push("Tags: " + tags.join(", ") + ".");
        }
        return {
          title: parsed.base,
          synopsis: seriesSynopsisParts.join(" "),
          image: firstImage,
          poster: firstImage,
          imdbId: "",
          type: "series",
          tags: tags,
          cast: [],
          rating: "8.5/10",
          webUrl: url,
          linkList: [
            {
              title: "Parts",
              directLinks: seriesParts.map(function (p) {
                return { title: p.title, link: p.link, type: "movie" };
              }),
            },
          ],
        };
      }
    }

    return {
      title,
      synopsis,
      image,
      poster: image,
      imdbId: "",
      type: "movie",
      tags: tags,
      cast: [],
      rating: "8.5/10",
      webUrl: url,
      linkList: [
        {
          title: "Stream Video",
          quality,
          directLinks: [
            {
              title,
              link: url,
              type: "movie",
            },
          ],
        },
      ],
    };
  } catch (err: any) {
    console.error("Rule34Video meta error:", err?.message || err);
    return {
      title: "Rule34Video",
      synopsis: "Watch video on Rule34Video.",
      image: "",
      poster: "",
      imdbId: "",
      type: "movie",
      tags: [],
      cast: [],
      rating: "8.0/10",
      linkList: [
        {
          title: "Stream Video",
          directLinks: [
            {
              title: "Play",
              link: url,
              type: "movie",
            },
          ],
        },
      ],
    };
  }
};
