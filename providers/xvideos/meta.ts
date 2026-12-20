import { Info, ProviderContext } from "../types";
import { parsePartTitle, fetchSeriesParts, isExplicitSeriesTitle } from "../series";

const URLS_ENDPOINT =
  "https://raw.githubusercontent.com/Manimanjar/vega-providers/main/urls.json";
const DEFAULT_BASE_URL = "https://www.xvideos.com";
const BASE_CACHE_KEY = "xvideos_baseUrlCacheV1";
let memoryCache = { data: null as any, expiresAt: 0 };

async function getBase(kvStore: any, axios: any): Promise<string> {
  if (kvStore && typeof kvStore.get === "function") {
    try {
      const custom = await kvStore.get("baseUrlOverride");
      if (custom && typeof custom === "string" && custom.trim().length > 0) {
        const cleanCustom = custom.trim().replace(/\/+$/, "");
        if (/^https?:\/\//i.test(cleanCustom) && cleanCustom !== DEFAULT_BASE_URL) {
          return cleanCustom;
        }
      }
    } catch (e) {}
  }

  const now = Date.now();
  if (memoryCache.data && now < memoryCache.expiresAt) {
    const cachedEntry = memoryCache.data["xvideos"];
    if (cachedEntry && cachedEntry.url) {
      return cachedEntry.url.replace(/\/+$/, "");
    }
  }

  if (kvStore && typeof kvStore.get === "function") {
    try {
      const cachedRaw = await kvStore.get(BASE_CACHE_KEY);
      if (cachedRaw) {
        const cached =
          typeof cachedRaw === "string" ? JSON.parse(cachedRaw) : cachedRaw;
        if (cached && cached.url && cached.expiresAt > now) {
          return String(cached.url).replace(/\/+$/, "");
        }
      }
    } catch (e) {}
    try {
      const learned = await kvStore.get("xvideos_learnedDomain");
      if (learned && typeof learned === "string" && learned.startsWith("http")) {
        return learned.replace(/\/+$/, "");
      }
    } catch (e) {}
  }

  return DEFAULT_BASE_URL;
}

function raceMirrors(
  candidateBases: string[],
  pathPart: string,
  axios: any,
  commonHeaders: any,
  signal?: AbortSignal,
  maxAttemptsPerMirror = 2
): Promise<{ html: string; workingBase: string; effectiveUrl: string } | null> {
  return new Promise((resolve) => {
    let resolved = false;
    let pending = candidateBases.length;
    if (pending === 0) {
      resolve(null);
      return;
    }

    const attemptMirror = (curBase: string, attempt: number) => {
      if (resolved || signal?.aborted) {
        pending--;
        if (pending === 0 && !resolved) resolve(null);
        return;
      }
      const targetUrl = `${curBase}${pathPart}`;
      axios
        .get(targetUrl, {
          headers: {
            ...commonHeaders,
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            Referer: `${curBase}/`,
            Accept:
              "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          },
          signal,
          timeout: 4500,
          maxRedirects: 5,
        })
        .then((res: any) => {
          if (resolved) return;
          const html = typeof res.data === "string" ? res.data : "";
          if (html.includes("html5player.setVideo")) {
            resolved = true;
            const finalUrl =
              res.request?.responseURL || res.request?.res?.responseUrl || targetUrl;
            const hostMatch = finalUrl.match(/^https?:\/\/[^\/]+/);
            resolve({
              html,
              workingBase: hostMatch ? hostMatch[0] : curBase,
              effectiveUrl: finalUrl,
            });
            return;
          }
          pending--;
          if (pending === 0 && !resolved) resolve(null);
        })
        .catch((err: any) => {
          if (resolved) return;
          const status = err?.response?.status;
          if (!signal?.aborted && !status && attempt < maxAttemptsPerMirror) {
            setTimeout(() => attemptMirror(curBase, attempt + 1), 100);
            return;
          }
          pending--;
          if (pending === 0 && !resolved) resolve(null);
        });
    };

    for (const curBase of candidateBases) {
      attemptMirror(curBase, 1);
    }
  });
}

function decodeHtmlEntities(input: string): string {
  const named: Record<string, string> = {
    amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
    iexcl: "\u00a1", cent: "\u00a2", pound: "\u00a3", copy: "\u00a9",
    laquo: "\u00ab", reg: "\u00ae", deg: "\u00b0", plusmn: "\u00b1",
    acute: "\u00b4", micro: "\u00b5", middot: "\u00b7", raquo: "\u00bb",
    frac14: "\u00bc", frac12: "\u00bd", frac34: "\u00be", iquest: "\u00bf",
    times: "\u00d7", divide: "\u00f7",
    Agrave: "\u00c0", Aacute: "\u00c1", Acirc: "\u00c2", Atilde: "\u00c3", Auml: "\u00c4", Aring: "\u00c5", AElig: "\u00c6",
    Ccedil: "\u00c7",
    Egrave: "\u00c8", Eacute: "\u00c9", Ecirc: "\u00ca", Euml: "\u00cb",
    Igrave: "\u00cc", Iacute: "\u00cd", Icirc: "\u00ce", Iuml: "\u00cf",
    ETH: "\u00d0", Ntilde: "\u00d1",
    Ograve: "\u00d2", Oacute: "\u00d3", Ocirc: "\u00d4", Otilde: "\u00d5", Ouml: "\u00d6", Oslash: "\u00d8",
    Ugrave: "\u00d9", Uacute: "\u00da", Ucirc: "\u00db", Uuml: "\u00dc",
    Yacute: "\u00dd", THORN: "\u00de", szlig: "\u00df",
    agrave: "\u00e0", aacute: "\u00e1", acirc: "\u00e2", atilde: "\u00e3", auml: "\u00e4", aring: "\u00e5", aelig: "\u00e6",
    ccedil: "\u00e7",
    egrave: "\u00e8", eacute: "\u00e9", ecirc: "\u00ea", euml: "\u00eb",
    igrave: "\u00ec", iacute: "\u00ed", icirc: "\u00ee", iuml: "\u00ef",
    eth: "\u00f0", ntilde: "\u00f1",
    ograve: "\u00f2", oacute: "\u00f3", ocirc: "\u00f4", otilde: "\u00f5", ouml: "\u00f6", oslash: "\u00f8",
    ugrave: "\u00f9", uacute: "\u00fa", ucirc: "\u00fb", uuml: "\u00fc",
    yacute: "\u00fd", thorn: "\u00fe", yuml: "\u00ff",
    OElig: "\u0152", oelig: "\u0153", Scaron: "\u0160", scaron: "\u0161", Yuml: "\u0178",
    ensp: " ", emsp: " ", thinsp: " ",
    ndash: "\u2013", mdash: "\u2014", lsquo: "\u2018", rsquo: "\u2019", sbquo: "\u201a",
    ldquo: "\u201c", rdquo: "\u201d", bdquo: "\u201e", hellip: "\u2026",
    bull: "\u2022", prime: "\u2032", Prime: "\u2033", euro: "\u20ac", trade: "\u2122",
    hearts: "\u2665", larr: "\u2190", uarr: "\u2191", rarr: "\u2192", darr: "\u2193", harr: "\u2194", ordf: "\u00aa", ordm: "\u00ba", sect: "\u00a7", para: "\u00b6", sup1: "\u00b9", sup2: "\u00b2", sup3: "\u00b3", spades: "\u2660", clubs: "\u2663", diams: "\u2666", starf: "\u2605",
  };
  return String(input || "").replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z0-9]+);/g, (full, ent) => {
    if (ent[0] === "#") {
      const code = ent[1] === "x" || ent[1] === "X"
        ? parseInt(ent.slice(2), 16)
        : parseInt(ent.slice(1), 10);
      if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) return full;
      try {
        return typeof String.fromCodePoint === "function"
          ? String.fromCodePoint(code)
          : (code <= 0xffff ? String.fromCharCode(code) : full);
      } catch (e) { return full; }
    }
    return named[ent] ?? named[ent.toLowerCase()] ?? full;
  });
}

function parseDurationSeconds(text: string): number {
  if (!text) return 0;
  let sec = 0;
  const hMatch = text.match(/(\d+)\s*h/i);
  const mMatch = text.match(/(\d+)\s*min/i);
  const sMatch = text.match(/(\d+)\s*sec/i);
  if (hMatch) sec += parseInt(hMatch[1], 10) * 3600;
  if (mMatch) sec += parseInt(mMatch[1], 10) * 60;
  if (sMatch) sec += parseInt(sMatch[1], 10);
  return sec;
}

export const getMeta = async function (params: {
  link: string;
  signal?: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Info> {
  const { link, signal, providerContext } = params || ({} as any);
  const { axios, cheerio, commonHeaders, kvStore } = providerContext || ({} as any);
  if (!axios || !cheerio || !link) {
    return { title: "XVideos Video", type: "movie", linkList: [] };
  }
  const baseUrl = await getBase(kvStore, axios);

  let pathPart = link || "";
  if (pathPart.startsWith("http")) {
    try {
      const parsedUrl = new URL(pathPart);
      pathPart = parsedUrl.pathname + parsedUrl.search;
    } catch (e) {}
  }
  if (!pathPart.startsWith("/")) {
    pathPart = "/" + pathPart;
  }
  pathPart = pathPart.replace(/\/THUMBNUM\//gi, "/0/");

  const candidateBases = [
    baseUrl,
    "https://www.xvideos.com",
    "https://www.xvideos3.com",
    "https://www.xvideos2.com",
  ].filter((b, idx, arr) => b && arr.indexOf(b) === idx);

  let effectiveUrl = `${baseUrl}${pathPart}`;

  try {
    let winner = await raceMirrors(candidateBases, pathPart, axios, commonHeaders, signal);
    if (!winner) {
      // One fast retry wave if all mirrors had a transient blip
      winner = await raceMirrors(candidateBases, pathPart, axios, commonHeaders, signal);
    }
    if (!winner) {
      throw new Error("No HTML returned from any XVideos mirror");
    }

    const { html, workingBase } = winner;
    effectiveUrl = winner.effectiveUrl;
    if (kvStore && typeof kvStore.set === "function" && workingBase) {
      try {
        Promise.resolve(kvStore.set("xvideos_learnedDomain", workingBase)).catch(() => {});
      } catch (e) {}
    }

    const $ = cheerio.load(html);

    const playerTitleMatch = html.match(
      /html5player\.setVideoTitle\s*\(\s*(['"])((?:\\.|(?!\1).)*)\1\s*\)/i
    );
    const decodedPlayerTitle = playerTitleMatch
      ? decodeHtmlEntities(playerTitleMatch[2].replace(/\\(['"\\])/g, "$1")).trim()
      : null;
    const title =
      decodedPlayerTitle ||
      $("h2.page-title, .page-title, title")
        .first()
        .text()
        .replace(/- XVIDEOS\.COM/i, "")
        .trim() ||
      "Video";

    // Prefer JPG thumbnails over .avif (React Native Android <Image> handles JPG reliably)
    const playerThumbMatch = html.match(
      /html5player\.setThumbUrl\s*\(\s*['"]([^'"]+)['"]\s*\)/i
    );
    const playerThumb169Match = html.match(
      /html5player\.setThumbUrl169\s*\(\s*['"]([^'"]+)['"]\s*\)/i
    );
    const ogImage = $('meta[property="og:image"]').attr("content") || "";
    const thumb169 = playerThumb169Match ? playerThumb169Match[1] : "";
    const thumbStd = playerThumbMatch ? playerThumbMatch[1] : "";

    const rawImage =
      (thumb169 && !/\.avif(?:$|[?#])/i.test(thumb169) ? thumb169 : "") ||
      (ogImage && !/\.avif(?:$|[?#])/i.test(ogImage) ? ogImage : "") ||
      thumbStd ||
      thumb169 ||
      ogImage ||
      "";
    const image = rawImage.replace(/THUMBNUM/g, "1").replace(/^\/\//, "https://");

    const tags: string[] = [];
    $('.video-tags-list a[href^="/tags/"]').each((_: any, el: any) => {
      const tagText = $(el).text().trim();
      if (tagText && tagText !== "Edit tags" && !tags.includes(tagText)) {
        tags.push(tagText);
      }
    });

    const cast: string[] = [];
    $(
      '.video-tags-list a[href^="/models/"], .video-tags-list a[href^="/amateurs/"]'
    ).each((_: any, el: any) => {
      const $el = $(el);
      let rawName = "";
      try {
        if (typeof $el.clone === "function") {
          const cloned = $el.clone();
          const rm = cloned.find(".count, .user-subscribe");
          if (rm && typeof rm.remove === "function") rm.remove();
          rawName = String(cloned.text() || "");
        } else {
          rawName = String($el.text() || "").replace(/\b\d+(?:[.,]\d+)?[kKmM]?\b/g, "");
        }
      } catch (eCast) {
        rawName = String($el.text() || "").replace(/\b\d+(?:[.,]\d+)?[kKmM]?\b/g, "");
      }
      const name = rawName
        .trim()
        .replace(/\s*\d+[kM]?$/, "");
      if (name && !cast.includes(name)) {
        cast.push(name);
      }
    });

    const duration = $(".duration, .video-duration").first().text().trim();
    const durationSec = parseDurationSeconds(duration);
    const hdMarkText = $(".video-hd-mark").first().text().trim().toLowerCase();
    const quality = hdMarkText
      ? hdMarkText.toUpperCase()
      : html.includes("setVideoUrlHigh")
      ? "HD"
      : "SD";

    const ratingMatch = $(".rating-good-perc").first().text().trim().match(/(\d+)/);
    const ratingVal = ratingMatch ? (parseInt(ratingMatch[1], 10) / 10).toFixed(1) : "8.2";
    const ratingStr = `${ratingVal}/10`;

    const synopsisParts = [
      `${title}${duration ? ` — ${duration}` : ""} • ${quality}.`,
    ];
    if (cast.length > 0) {
      synopsisParts.push(`Starring ${cast.join(", ")}.`);
    }
    if (tags.length > 0) {
      synopsisParts.push(`Tags: ${tags.join(", ")}.`);
    }
    const synopsis = synopsisParts.join(" ");

    const parsed = parsePartTitle(title);
    if (parsed && parsed.partNum != null && isExplicitSeriesTitle(title)) {
      let seriesParts: any[] = [];
      try {
        seriesParts = await Promise.race([
          fetchSeriesParts({
            axios: axios,
            cheerio: cheerio,
            baseUrl: workingBase,
            site: "xvideos",
            baseTitle: parsed.base,
            commonHeaders: commonHeaders,
            signal: signal,
          }),
          new Promise<any[]>((resolve) => setTimeout(() => resolve([]), 1500)),
        ]);
      } catch (e) {
        seriesParts = [];
      }
      if (seriesParts.length >= 2) {
        const firstImage = (seriesParts[0] && seriesParts[0].image) || image;
        const seriesSynopsisParts = [
          parsed.base + " — " + seriesParts.length + " parts • " + quality + ".",
        ];
        if (cast.length > 0) {
          seriesSynopsisParts.push("Starring " + cast.join(", ") + ".");
        }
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
          cast: cast,
          rating: ratingStr,
          duration: durationSec || 600,
          webUrl: effectiveUrl,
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
      cast: cast,
      rating: ratingStr,
      duration: durationSec || 600,
      webUrl: effectiveUrl,
      linkList: [
        {
          title: "Stream Video",
          quality,
          directLinks: [
            {
              title: title,
              link: effectiveUrl,
              type: "movie",
            },
          ],
        },
      ],
    };
  } catch (err: any) {
    console.error("XVideos meta error:", err?.message || err);
    return {
      title: "XVideos Video",
      synopsis: "Watch video on XVideos.",
      image: "",
      poster: "",
      imdbId: "",
      type: "movie",
      tags: [],
      cast: [],
      rating: "8.0/10",
      duration: 600,
      webUrl: effectiveUrl,
      linkList: [
        {
          title: "Stream Video",
          directLinks: [
            {
              title: "Play",
              link: effectiveUrl,
              type: "movie",
            },
          ],
        },
      ],
    };
  }
};
