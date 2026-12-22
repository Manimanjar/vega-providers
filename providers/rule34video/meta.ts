import { Info, ProviderContext } from "../types";
import { parsePartTitle, fetchSeriesParts, isExplicitSeriesTitle } from "../series";

const DEFAULT_BASE_URL = "https://rule34video.com";
const RELAY_BASE = "https://vega-tv.vercel.app";
const HTTP_ORIGIN_RE = /^https?:\/\//i;
const CHROME_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
let memoryCache = { data: null as any, expiresAt: 0 };

function isDdosChallengeHtml(html: string): boolean {
  if (!html) return false;
  if (/item\s+thumb|data-video-card-id|flashvars|vp-tags/i.test(html)) return false;
  return /ddos-guard|access denied\.|checking your browser/i.test(html.slice(0, 1200));
}

function buildProxyUrl(targetUrl: string, baseUrl: string): string {
  return (
    RELAY_BASE +
    "/api/proxy?referer=" +
    encodeURIComponent(baseUrl + "/") +
    "&origin=" +
    encodeURIComponent(baseUrl) +
    "&url=" +
    encodeURIComponent(targetUrl)
  );
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  ndash: "\u2013", mdash: "\u2014", lsquo: "\u2018", rsquo: "\u2019",
  ldquo: "\u201c", rdquo: "\u201d", hellip: "\u2026", copy: "\u00a9",
  reg: "\u00ae", trade: "\u2122", times: "\u00d7", divide: "\u00f7",
  deg: "\u00b0", middot: "\u00b7", bull: "\u2022", iexcl: "\u00a1",
  iquest: "\u00bf", cent: "\u00a2", pound: "\u00a3", yen: "\u00a5",
  euro: "\u20ac", laquo: "\u00ab", raquo: "\u00bb",
  larr: "\u2190", uarr: "\u2191", rarr: "\u2192", darr: "\u2193",
  harr: "\u2194", hearts: "\u2665", spades: "\u2660", clubs: "\u2663",
  diams: "\u2666",
  Agrave: "\u00c0", Aacute: "\u00c1", Acirc: "\u00c2", Atilde: "\u00c3",
  Auml: "\u00c4", Aring: "\u00c5", AElig: "\u00c6", Ccedil: "\u00c7",
  Egrave: "\u00c8", Eacute: "\u00c9", Ecirc: "\u00ca", Euml: "\u00cb",
  Igrave: "\u00cc", Iacute: "\u00cd", Icirc: "\u00ce", Iuml: "\u00cf",
  ETH: "\u00d0", Ntilde: "\u00d1", Ograve: "\u00d2", Oacute: "\u00d3",
  Ocirc: "\u00d4", Otilde: "\u00d5", Ouml: "\u00d6", Oslash: "\u00d8",
  Ugrave: "\u00d9", Uacute: "\u00da", Ucirc: "\u00db", Uuml: "\u00dc",
  Yacute: "\u00dd", THORN: "\u00de", szlig: "\u00df",
  agrave: "\u00e0", aacute: "\u00e1", acirc: "\u00e2", atilde: "\u00e3",
  auml: "\u00e4", aring: "\u00e5", aelig: "\u00e6", ccedil: "\u00e7",
  egrave: "\u00e8", eacute: "\u00e9", ecirc: "\u00ea", euml: "\u00eb",
  igrave: "\u00ec", iacute: "\u00ed", icirc: "\u00ee", iuml: "\u00ef",
  eth: "\u00f0", ntilde: "\u00f1", ograve: "\u00f2", oacute: "\u00f3",
  ocirc: "\u00f4", otilde: "\u00f5", ouml: "\u00f6", oslash: "\u00f8",
  ugrave: "\u00f9", uacute: "\u00fa", ucirc: "\u00fb", uuml: "\u00fc",
  yacute: "\u00fd", thorn: "\u00fe", yuml: "\u00ff",
};

function decodeHtmlEntities(input: any): string {
  let s = String(input == null ? "" : input);
  if (s.indexOf("&") === -1) return s;
  for (let pass = 0; pass < 2; pass++) {
    const next = s.replace(/&(#x[0-9a-f]+|#\d+|[a-zA-Z]+);/g, (full, ent) => {
      if (ent.charAt(0) === "#") {
        const cp =
          ent.charAt(1) === "x" || ent.charAt(1) === "X"
            ? parseInt(ent.slice(2), 16)
            : parseInt(ent.slice(1), 10);
        if (!isNaN(cp) && cp > 0 && cp <= 0x10ffff) {
          try {
            return String.fromCodePoint(cp);
          } catch (e) {
            return full;
          }
        }
        return full;
      }
      return Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, ent)
        ? NAMED_ENTITIES[ent]
        : full;
    });
    if (next === s) break;
    s = next;
  }
  return s;
}

// "... - Rule34video.com" left a dangling ".com" behind the old
// /- Rule34Video/i strip (the site title has the TLD attached).
function cleanSiteTitle(t: string): string {
  return decodeHtmlEntities(t).replace(/\s*-\s*Rule34video(\.com)?\s*$/i, "").trim();
}

function normalizeUrl(raw: string, baseUrl: string): string {
  const s = decodeHtmlEntities(raw).trim().replace(/\\\//g, "/");
  if (!s || s === "#" || /^javascript:/i.test(s) || /^data:/i.test(s)) return "";
  if (HTTP_ORIGIN_RE.test(s)) return s;
  if (s.startsWith("//")) return "https:" + s;
  return `${baseUrl.replace(/\/+$/, "")}${s.startsWith("/") ? "" : "/"}${s}`;
}

function upgradeImage(raw: string, baseUrl: string): string {
  const u = normalizeUrl(raw, baseUrl);
  if (!u) return "";
  if (u.includes("/contents/videos_screenshots/")) {
    return u.replace(/\/\d+x\d+\/\d+\.jpg$/i, "/preview.jpg");
  }
  return u;
}

async function getBase(kvStore: any): Promise<string> {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const custom = await kvStore.get("baseUrlOverride");
      if (custom && typeof custom === "string") {
        const cleanCustom = custom.trim().replace(/\/+$/, "");
        if (cleanCustom && HTTP_ORIGIN_RE.test(cleanCustom) && cleanCustom !== DEFAULT_BASE_URL) {
          return cleanCustom;
        }
      }
    } catch (e) {}
  }

  const now = Date.now();
  if (memoryCache.data && now < memoryCache.expiresAt) {
    const cachedEntry = memoryCache.data["rule34video"];
    if (cachedEntry && cachedEntry.url && HTTP_ORIGIN_RE.test(String(cachedEntry.url))) {
      return String(cachedEntry.url).trim().replace(/\/+$/, "");
    }
  }

  if (kvStore && typeof kvStore.get === "function") {
    try {
      const cachedRaw = await kvStore.get("rule34video_baseUrlCacheV1");
      if (cachedRaw) {
        const cached = typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && HTTP_ORIGIN_RE.test(String(cached.url)) && cached.expiresAt > now) {
          return String(cached.url).trim().replace(/\/+$/, "");
        }
      }
    } catch (e) {}
    try {
      const learned = await kvStore.get("rule34video_learnedDomain");
      if (
        learned &&
        typeof learned === "string" &&
        /^https:\/\//i.test(learned.trim()) &&
        learned.indexOf("vega-tv.vercel.app") === -1
      ) {
        return learned.trim().replace(/\/+$/, "");
      }
    } catch (e) {}
  }

  return DEFAULT_BASE_URL;
}

function updateLearnedDomain(res: any, baseUrl: string, kvStore: any): void {
  try {
    const body = res && typeof res.data === "string" ? res.data : "";
    if (!body || !/item\s+thumb|data-video-card-id|flashvars|rule34video/i.test(body)) return;
    const finalUrl =
      (res && res.request && (res.request.responseURL || (res.request.res && res.request.res.responseUrl))) ||
      (res && res.config && res.config.url);
    if (finalUrl && typeof finalUrl === "string" && /^https:\/\//i.test(finalUrl)) {
      const origin = new URL(finalUrl).origin;
      if (
        origin &&
        /^https:\/\//i.test(origin) &&
        origin !== baseUrl &&
        origin.indexOf("vega-tv.vercel.app") === -1 &&
        kvStore &&
        typeof kvStore.set === "function"
      ) {
        Promise.resolve(kvStore.set("rule34video_learnedDomain", origin)).catch(() => {});
      }
    }
  } catch (e) {}
}

function detectQualityFromPlayer(html: string, $: any): string {
  const candidates: string[] = [];
  for (const m of html.matchAll(/(video_(?:alt_)?url\d*_text):\s*['"]([^'"]+)['"]/g)) {
    candidates.push(String(m[2] || "").toLowerCase());
  }
  for (const m of html.matchAll(/(video_(?:alt_)?url\d*):\s*['"](https?:\/\/[^'"]+)['"]/g)) {
    candidates.push(String(m[2] || "").toLowerCase());
  }
  $("a.tag_item_download, a[href*='download=true']").each((_: any, el: any) => {
    const href = String($(el).attr("href") || "").toLowerCase();
    const txt = String($(el).text() || "").toLowerCase();
    candidates.push(txt, href);
  });
  let best = 0;
  for (const c of candidates) {
    if (c.includes("2160") || /\b4k\b/.test(c) || c.includes("_4k")) best = Math.max(best, 2160);
    else if (c.includes("1080")) best = Math.max(best, 1080);
    else if (c.includes("720")) best = Math.max(best, 720);
    else if (c.includes("480")) best = Math.max(best, 480);
    else if (c.includes("360")) best = Math.max(best, 360);
  }
  return best > 0 ? best + "p" : "720p";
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

export const getMeta = async function (params: {
  link: string;
  signal?: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Info> {
  const { link, signal, providerContext } = params || ({} as any);
  const { axios, cheerio, commonHeaders, kvStore } = providerContext || ({} as any);
  if (!axios || !cheerio || !link) {
    return { title: "Rule34Video", type: "movie", linkList: [] };
  }
  const baseUrl = await getBase(kvStore);
  const url = normalizeUrl(link, baseUrl);
  if (!url) {
    return { title: "Rule34Video", type: "movie", linkList: [] };
  }

  const storedAlbum = await getStoredAlbum(kvStore, url, link);
  if (storedAlbum) {
    const label = decodeHtmlEntities(
      storedAlbum.label ||
        (storedAlbum.albumType === "compilation"
          ? "Compilation"
          : storedAlbum.albumType === "collection"
          ? "Collection"
          : "Videos")
    );
    const firstImage = upgradeImage(storedAlbum.image || "", baseUrl) || `${baseUrl}/apple-touch-icon.png`;
    return {
      title: decodeHtmlEntities(storedAlbum.title || label),
      synopsis: `${label} album — ${storedAlbum.items.length} videos.`,
      image: firstImage,
      poster: firstImage,
      imdbId: "",
      type: "series",
      tags: [],
      rating: "8.5/10",
      webUrl: url,
      linkList: [
        {
          title: label,
          directLinks: storedAlbum.items.map((item: any) => ({
            title: decodeHtmlEntities(item.title),
            link: normalizeUrl(item.link, baseUrl) || item.link,
            type: "movie",
          })),
        },
      ],
    };
  }

  if (signal && signal.aborted) {
    return { title: "Rule34Video", type: "movie", linkList: [] };
  }

  try {
    const reqHeaders = {
      ...(commonHeaders || {}),
      "User-Agent": CHROME_UA,
      Accept:
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
      "Accept-Language": "en-US,en;q=0.9",
      "Upgrade-Insecure-Requests": "1",
      Referer: baseUrl + "/",
    };
    let res: any = null;
    let html = "";
    let needProxy = false;
    let directErr: any = null;
    try {
      res = await axios.get(url, {
        headers: reqHeaders,
        signal,
        timeout: 12000,
        maxRedirects: 5,
      });
      html = res && typeof res.data === "string" ? res.data : "";
      if (isDdosChallengeHtml(html)) needProxy = true;
    } catch (eDirect: any) {
      directErr = eDirect;
      const st = eDirect && eDirect.response && eDirect.response.status;
      if (st === 404 || st === 410 || (signal && signal.aborted)) throw eDirect;
      if (eDirect && (eDirect.name === "AbortError" || eDirect.code === "ERR_CANCELED")) throw eDirect;
      if (st === 403 || st === 503) needProxy = true;
      else throw eDirect;
    }

    if (needProxy && !(signal && signal.aborted)) {
      try {
        const pRes = await axios.get(buildProxyUrl(url, baseUrl), {
          signal,
          timeout: 12000,
          maxRedirects: 3,
        });
        const pHtml = pRes && typeof pRes.data === "string" ? pRes.data : "";
        if (pHtml && !isDdosChallengeHtml(pHtml)) {
          res = pRes;
          html = pHtml;
          directErr = null;
        }
      } catch (eProxy) {
        if (directErr) throw directErr;
      }
    }

    if (directErr) throw directErr;
    updateLearnedDomain(res, baseUrl, kvStore);

    if (!html || isDdosChallengeHtml(html)) {
      return { title: "Rule34Video", type: "movie", linkList: [] };
    }
    const $ = cheerio.load(html);

    if (url.includes("/tags/") || url.includes("/categories/")) {
      const directLinks: { title: string; link: string; type: "movie" }[] = [];
      const seenIds = new Set<string>();
      $(".item.thumb, [data-video-card-id]").each((_: any, element: any) => {
        const $el = $(element);
        const linkEl = $el.find("a.th, a[href*='/video/']").first();
        const rawHref = linkEl.attr("href") || "";
        const rawTitle = decodeHtmlEntities(
          linkEl.attr("title") ||
            $el.find("img.thumb").attr("alt") ||
            linkEl.text() ||
            ""
        ).trim();

        if (!rawHref || !rawTitle) return;
        if (/^advertisement$/i.test(rawTitle) || !/\/video\/\d+/i.test(rawHref)) return;
        const idM = rawHref.match(/\/video\/(\d+)/i);
        const vid = idM ? idM[1] : rawHref;
        if (seenIds.has(vid)) return;
        seenIds.add(vid);

        const abs = normalizeUrl(rawHref, baseUrl);
        if (!abs) return;
        directLinks.push({
          title: rawTitle,
          link: abs,
          type: "movie",
        });
      });

      const tagTitle = (
        decodeHtmlEntities($("h1").first().text()) ||
        cleanSiteTitle($("title").text()) ||
        "Tag Playlist"
      )
        .replace(/\s+/g, " ")
        .trim();

      const rawFirst = $(".item.thumb img").first();
      const firstCandidates = [
        rawFirst.attr("data-rd-src"),
        rawFirst.attr("data-original"),
        rawFirst.attr("src"),
        rawFirst.attr("data-rd-jpg"),
      ];
      let firstImage = "";
      for (const c of firstCandidates) {
        const up = upgradeImage(c || "", baseUrl);
        if (up) {
          firstImage = up;
          break;
        }
      }
      if (!firstImage) firstImage = `${baseUrl}/apple-touch-icon.png`;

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
        webUrl: url,
        linkList: [
          {
            title: "Videos",
            directLinks,
          },
        ],
      };
    }

    const noPlayerMsg = $(".no-player .message").first().text().replace(/\s+/g, " ").trim();
    if (noPlayerMsg && !/video_(?:alt_)?url\d*\s*:/i.test(html)) {
      return {
        title: "Unavailable",
        synopsis: noPlayerMsg,
        image: "",
        poster: "",
        imdbId: "",
        type: "movie",
        tags: [],
        cast: [],
        rating: "0/10",
        webUrl: url,
        linkList: [],
      };
    }

    const title = (
      decodeHtmlEntities($("h1").first().text()) ||
      decodeHtmlEntities($("meta[property='og:title']").attr("content")) ||
      cleanSiteTitle($("title").text()) ||
      "Video"
    )
      .replace(/\s+/g, " ")
      .trim();

    const thumbMatch = html.match(/"thumbnailUrl"\s*:\s*"([^"]+)"/i);
    let image = upgradeImage((thumbMatch && thumbMatch[1]) || "", baseUrl);
    if (!image) {
      const idMatch = url.match(/\/video\/(\d+)/);
      if (idMatch) {
        const vid = parseInt(idMatch[1], 10);
        const bucket = Math.floor(vid / 1000) * 1000;
        image = `${baseUrl}/contents/videos_screenshots/${bucket}/${vid}/preview.jpg`;
      }
    }

    const quality = detectQualityFromPlayer(html, $);

    const tags: string[] = [];
    const seenTagLower = new Set<string>();
    const addTag = (raw: string) => {
      const t = decodeHtmlEntities(raw).replace(/\s+/g, " ").trim();
      const k = t.toLowerCase();
      if (t && t !== "Tags" && !seenTagLower.has(k)) {
        seenTagLower.add(k);
        tags.push(t);
      }
    };
    const fvCatsM = html.match(/\bvideo_categories\s*:\s*['"]([^'"]+)['"]/i);
    if (fvCatsM && fvCatsM[1]) {
      for (const c of fvCatsM[1].split(",")) addTag(c);
    }
    $('.vp-tags a[href*="/tags/"]').each((_: any, el: any) => {
      addTag($(el).text());
    });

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

    const parsed = parsePartTitle(title);
    if (parsed && parsed.partNum != null && isExplicitSeriesTitle(title) && !(signal && signal.aborted)) {
      let seriesParts: any[] = [];
      try {
        seriesParts = await Promise.race([
          fetchSeriesParts({
            axios,
            cheerio,
            baseUrl,
            site: "rule34video",
            baseTitle: parsed.base,
            commonHeaders,
            signal,
          }),
          new Promise<any[]>((resolve) => setTimeout(() => resolve([]), 1500)),
        ]);
      } catch (e) {
        seriesParts = [];
      }
      if (seriesParts.length >= 2) {
        const firstImage = upgradeImage((seriesParts[0] && seriesParts[0].image) || "", baseUrl) || image;
        const seriesSynopsisParts = [
          parsed.base + " — " + seriesParts.length + " parts • " + quality + ".",
        ];
        if (tags.length > 0) {
          seriesSynopsisParts.push("Tags: " + tags.join(", ") + ".");
        }
        return {
          title: decodeHtmlEntities(parsed.base),
          synopsis: seriesSynopsisParts.join(" "),
          image: firstImage,
          poster: firstImage,
          imdbId: "",
          type: "series",
          tags,
          cast: [],
          rating: "8.5/10",
          webUrl: url,
          linkList: [
            {
              title: "Parts",
              directLinks: seriesParts.map((p) => ({
                title: decodeHtmlEntities(p.title),
                link: p.link,
                type: "movie",
              })),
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
      tags,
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
    if ((signal && signal.aborted) || (err && (err.name === "AbortError" || err.code === "ERR_CANCELED"))) {
      return { title: "Rule34Video", type: "movie", linkList: [] };
    }
    const status = err && err.response && err.response.status;
    console.error("Rule34Video meta error:", err?.message || err);
    if (status === 404 || status === 410) {
      return {
        title: "Not Found",
        synopsis: "Video not found on Rule34Video.",
        image: "",
        poster: "",
        imdbId: "",
        type: "movie",
        tags: [],
        cast: [],
        rating: "0/10",
        linkList: [],
      };
    }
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
