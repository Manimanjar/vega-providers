import base64
import datetime
import ipaddress
import json
import os
import re
import socket
import ssl
import subprocess
import urllib.request
from urllib.parse import urlparse

REPO_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URLS_JSON_PATH = os.path.join(REPO_DIR, "urls.json")
ENV_PATH = os.path.join(REPO_DIR, ".env")

FILMYFLY_DISCOVERY_API = "https://google.analytis.top/analytisa"
DEAD_FILMYFLY_HOSTS = ("filmyfly.immo", "filmyfly.kred", "filmyfly.haus")
CANDIDATE_PORNHUB_MIRRORS = [
    "https://www.pornhub.org",
    "https://rt.pornhub.com",
    "https://www.pornhub.net",
    "https://www.pornhub.com",
]

USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)


def load_env(path):
    env_vars = {}
    if os.path.exists(path):
        with open(path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    k, v = line.split("=", 1)
                    k, v = k.strip(), v.strip()
                    if len(v) >= 2 and v[0] == v[-1] and v[0] in ("'", '"'):
                        v = v[1:-1]
                    env_vars[k] = v
    return env_vars


def is_safe_public_https_url(url: str) -> bool:
    try:
        parsed = urlparse(url)
    except Exception:
        return False
    if parsed.scheme != "https" or not parsed.hostname:
        return False
    if parsed.username or parsed.password:
        return False
    host = parsed.hostname.lower()
    if host == "localhost" or host.endswith((".localhost", ".local", ".internal")):
        return False
    try:
        ip = ipaddress.ip_address(host)
        return not (ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast)
    except ValueError:
        pass
    try:
        for info in socket.getaddrinfo(host, None):
            ip = ipaddress.ip_address(info[4][0])
            if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast:
                return False
    except Exception:
        return False
    return True


def fetch_filmyfly_discovery() -> str | None:
    now = datetime.datetime.now(datetime.timezone.utc)
    v = f"{now.year}-{now.month}-{now.day}-{now.hour}"
    url = f"{FILMYFLY_DISCOVERY_API}?v={v}"
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "application/json, text/plain, */*",
        },
    )
    ctx = ssl.create_default_context()
    try:
        with urllib.request.urlopen(req, timeout=10, context=ctx) as resp:
            raw = resp.read().decode("utf-8", errors="strict")
            data = json.loads(raw)
            encoded = data.get("c", "")
            if not encoded:
                return None
            decoded = base64.b64decode(encoded, validate=True).decode("utf-8", errors="strict").strip()
            parsed = urlparse(decoded)
            origin = f"{parsed.scheme}://{parsed.netloc}".rstrip("/")
            if not is_safe_public_https_url(origin):
                print(f"[Discovery] Rejected unsafe URL: {origin}")
                return None
            host = (parsed.hostname or "").lower()
            if any(host == d or host.endswith("." + d) for d in DEAD_FILMYFLY_HOSTS):
                print(f"[Discovery] Rejected dead host: {host}")
                return None
            return origin
    except Exception as e:
        print(f"[Discovery] Error fetching FilmyFly discovery API: {e}")
        return None


def probe_mirror(url: str, marker_re: re.Pattern | None = None, block_hosts=()) -> str | None:
    if not is_safe_public_https_url(url):
        return None
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    ctx = ssl.create_default_context()
    try:
        with urllib.request.urlopen(req, timeout=10, context=ctx) as resp:
            final_url = resp.geturl()
            parsed = urlparse(final_url)
            origin = f"{parsed.scheme}://{parsed.netloc}".rstrip("/")
            if not is_safe_public_https_url(origin):
                return None
            host = (parsed.hostname or "").lower()
            if any(host == d or host.endswith("." + d) for d in block_hosts):
                return None
            body = resp.read(256 * 1024).decode("utf-8", errors="ignore")
            if resp.status == 200 and len(body) > 2000:
                if marker_re and not marker_re.search(body):
                    return None
                return origin
    except Exception:
        pass
    return None


def main():
    if not os.path.exists(URLS_JSON_PATH):
        print(f"Error: {URLS_JSON_PATH} not found.")
        return

    with open(URLS_JSON_PATH, "r", encoding="utf-8") as f:
        urls_data = json.load(f)

    changed = False

    # 1. Check FilmyFly (require live HTML marker validation before persisting!)
    ff_marker = re.compile(r"row-thumb-link|movie-category|A10", re.IGNORECASE)
    if "filmyfly" in urls_data:
        discovered = fetch_filmyfly_discovery()
        verified_ff = probe_mirror(discovered, ff_marker, DEAD_FILMYFLY_HOSTS) if discovered else None
        if verified_ff:
            current_ff = urls_data["filmyfly"].get("url")
            if current_ff != verified_ff:
                print(f"[FilmyFly] Updated URL: {current_ff} -> {verified_ff}")
                urls_data["filmyfly"]["url"] = verified_ff
                mirrors = [m for m in urls_data["filmyfly"].get("mirrors", []) if m != verified_ff]
                urls_data["filmyfly"]["mirrors"] = [verified_ff] + mirrors
                changed = True
            else:
                print(f"[FilmyFly] Verified current URL: {current_ff}")
        else:
            print("[FilmyFly] Discovery URL unavailable or failed HTML validation; keeping existing.")

    # 2. Probe PornHub mirrors without blindly clobbering manual entries.
    if "pornhub" in urls_data:
        ph_marker = re.compile(r"viewkey=|pcVideoListItem|videoblock", re.IGNORECASE)
        healthy = []
        for candidate in CANDIDATE_PORNHUB_MIRRORS:
            res = probe_mirror(candidate, ph_marker)
            if res and res not in healthy:
                healthy.append(res)
        if healthy:
            current_ph = urls_data["pornhub"].get("url")
            if current_ph not in healthy:
                urls_data["pornhub"]["url"] = healthy[0]
                changed = True
                print(f"[PornHub] Updated URL: {current_ph} -> {healthy[0]}")
            else:
                print(f"[PornHub] Verified current URL: {current_ph}")

    if changed:
        tmp_path = URLS_JSON_PATH + ".tmp"
        with open(tmp_path, "w", encoding="utf-8") as f:
            json.dump(urls_data, f, indent=2)
            f.write("\n")
        os.replace(tmp_path, URLS_JSON_PATH)
        print("[urls.json] Updated atomically.")

        env_vars = load_env(ENV_PATH)
        token = os.environ.get("GITHUB_TOKEN") or env_vars.get("GITHUB_TOKEN")
        if token:
            try:
                auth_header = base64.b64encode(f"x-access-token:{token}".encode("utf-8")).decode("ascii")
                git_env = os.environ.copy()
                git_env["GIT_TERMINAL_PROMPT"] = "0"
                subprocess.run(["git", "add", "urls.json"], cwd=REPO_DIR, check=True, env=git_env)
                subprocess.run(
                    ["git", "commit", "-m", "chore: auto-update verified provider domains [skip ci]"],
                    cwd=REPO_DIR,
                    check=True,
                    env=git_env,
                )
                subprocess.run(
                    [
                        "git",
                        "-c",
                        f"http.https://github.com/.extraheader=AUTHORIZATION: basic {auth_header}",
                        "push",
                        "origin",
                        "main",
                    ],
                    cwd=REPO_DIR,
                    check=True,
                    env=git_env,
                    capture_output=True,
                )
                print("[Git] Successfully pushed updated urls.json")
            except subprocess.CalledProcessError as e:
                print(f"[Git] Push failed with exit code {e.returncode}")
    else:
        print("[Done] No changes needed.")


if __name__ == "__main__":
    main()
