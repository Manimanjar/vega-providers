const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST || "127.0.0.1";
const ROOT_DIR = fs.realpathSync(__dirname);
const DIST_DIR = path.join(ROOT_DIR, "dist");
const MANIFEST_PATH = path.join(ROOT_DIR, "manifest.json");

const DIST_PATH_RE = /^\/dist\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+\.js)$/;

function sendJson(res, status, body) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(JSON.stringify(body));
}

function sendFile(res, filePath, contentType, method) {
  let realPath;
  try {
    realPath = fs.realpathSync(filePath);
  } catch {
    sendJson(res, 404, { error: "Not found" });
    return;
  }
  const allowedRoot = filePath === MANIFEST_PATH ? ROOT_DIR : DIST_DIR;
  if (realPath !== MANIFEST_PATH && !realPath.startsWith(allowedRoot + path.sep)) {
    sendJson(res, 403, { error: "Forbidden" });
    return;
  }
  fs.stat(realPath, (statErr, stat) => {
    if (statErr || !stat.isFile()) {
      sendJson(res, 404, { error: "Not found" });
      return;
    }
    res.writeHead(200, {
      "Content-Type": contentType,
      "Content-Length": stat.size,
      "X-Content-Type-Options": "nosniff",
    });
    if (method === "HEAD") {
      res.end();
      return;
    }
    const stream = fs.createReadStream(realPath);
    stream.on("error", () => {
      if (!res.headersSent) sendJson(res, 500, { error: "Read error" });
      else res.destroy();
    });
    stream.pipe(res);
  });
}

const server = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }
  if (req.method !== "GET" && req.method !== "HEAD") {
    sendJson(res, 405, { error: "Method not allowed" });
    return;
  }

  let pathname;
  try {
    const parsedUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    pathname = decodeURIComponent(parsedUrl.pathname);
  } catch {
    sendJson(res, 400, { error: "Bad request" });
    return;
  }

  if (pathname === "/manifest.json") {
    sendFile(res, MANIFEST_PATH, "application/json; charset=utf-8", req.method);
    return;
  }

  const distMatch = pathname.match(DIST_PATH_RE);
  if (distMatch) {
    const target = path.join(DIST_DIR, distMatch[1], distMatch[2]);
    sendFile(res, target, "application/javascript; charset=utf-8", req.method);
    return;
  }

  sendJson(res, 404, { error: "Not found" });
});

server.on("error", (err) => {
  console.error("Server error:", err.message);
  process.exitCode = 1;
});

server.listen(PORT, HOST, () => {
  console.log(`Vega providers dev server listening on http://${HOST}:${PORT}`);
});
