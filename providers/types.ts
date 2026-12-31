export interface Post {
  title: string;
  link: string;
  image: string;
  provider?: string;
  aspectRatio?: number | string;
  borderRadius?: number;
  tag?: string;
  cornerTag?: string;
  preview?: string | { url: string; type?: "video" | "gif" | "image"; headers?: Record<string, string> };
  previewVideo?: string;
  previewGif?: string;
  previewHeaders?: Record<string, string>;
  id?: string;
  type?: "movie" | "series";
  year?: number;
  rating?: number;
  background?: string;
  logo?: string;
  description?: string;
  genres?: string[];
  isAnime?: boolean;
  /** Internal duration cache (seconds) stripped/ignored by Vega UI. */
  _dur?: number;
}

export interface DirectLink {
  title: string;
  link: string;
  type?: "movie" | "series" | string;
  description?: string;
  image?: string;
  quickDownload?: boolean;
  skip?: SkipInterval[];
}

export interface LinkListGroup {
  title: string;
  quality?: string;
  episodesLink?: string;
  quickDownload?: boolean;
  directLinks?: DirectLink[];
}

export interface SkipInterval {
  title?: string;
  from: number;
  to: number;
}

export interface TextTrack {
  title: string;
  language: string;
  type: "application/x-subrip" | "application/ttml+xml" | "text/vtt";
  uri: string;
}

export interface StreamDrm {
  type: "widevine" | "playready" | "clearkey" | "fairplay";
  licenseServer?: string;
  headers?: Record<string, string>;
  clearKeys?: Record<string, string>;
  multiDrm?: boolean;
  contentId?: string;
  certificateUrl?: string;
  base64Certificate?: boolean;
}

export interface Info {
  title: string;
  synopsis?: string;
  image?: string;
  logo?: string;
  poster?: string;
  imdbId?: string;
  tmdbId?: number | string;
  type?: "movie" | "series" | string;
  quickDownload?: boolean;
  populateMeta?: boolean;
  webUrl?: string;
  tags?: string[];
  cast?: string[];
  views?: number;
  rating?: string;
  duration?: number;
  trailerUrl?: string;
  linkList?: LinkListGroup[];
}

export interface Stream {
  server: string;
  link: string;
  type: "m3u8" | "mp4" | "mkv" | string;
  quality?: "360" | "480" | "720" | "1080" | "2160" | string;
  tag?: string;
  tags?: string[];
  subtitles?: TextTrack[];
  headers?: Record<string, string>;
  drm?: StreamDrm;
  skip?: SkipInterval[];
  chapters?: { start: number; title: string }[];
  downloadOptions?: any[];
}

export interface OpenWebViewOptions {
  title?: string;
  description?: string;
  headers?: Record<string, string>;
  waitForCookie?: string;
  force?: boolean;
  timeoutMs?: number;
  injectedJavaScript?: string;
}

export interface OpenWebViewResult {
  data: string;
  cookie?: string;
  cookies?: Record<string, string>;
  url?: string;
  messages?: any[];
}

export interface ProviderKvStore {
  get: <T = any>(key: string) => Promise<T | undefined>;
  set: (key: string, value: any) => Promise<void>;
  delete?: (key: string) => Promise<boolean>;
  keys?: () => Promise<string[]>;
  clear?: () => Promise<void>;
}

export interface ProviderContext {
  axios: any;
  cheerio: any;
  Crypto?: any;
  commonHeaders: Record<string, string>;
  getBaseUrl?: (providerValue: string) => Promise<string>;
  getCookies?: (url: string) => Promise<Record<string, string>>;
  openWebView?: (url: string, options?: OpenWebViewOptions) => Promise<OpenWebViewResult>;
  kvStore: ProviderKvStore;
}

export interface SettingsField {
  key: string;
  type: "text" | "toggle" | "select" | "multiselect" | "number" | "button";
  label: string;
  description?: string;
  placeholder?: string;
  defaultValue?: any;
  options?: { label: string; value: string }[];
  min?: number;
  max?: number;
  step?: number;
  actionLabel?: string;
  destructive?: boolean;
}
