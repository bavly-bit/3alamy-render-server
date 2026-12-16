const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 8080;
const SITE_DIR = path.join(__dirname, "site");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav"
};

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise((resolve) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) req.destroy();
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({ raw });
      }
    });
    req.on("error", () => resolve({}));
  });
}

function serveStaticFile(urlPath, res) {
  let cleanPath = decodeURIComponent(urlPath.split("?")[0]);
  if (cleanPath === "/") {
    cleanPath = fs.existsSync(path.join(SITE_DIR, "home.html"))
      ? "/home.html"
      : "/index.html";
  }

  const resolvedPath = path.resolve(SITE_DIR, "." + cleanPath);
  if (!resolvedPath.startsWith(path.resolve(SITE_DIR))) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    return res.end("Forbidden");
  }

  let filePath = resolvedPath;
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    const candidate = path.join(filePath, "index.html");
    filePath = fs.existsSync(candidate) ? candidate : "";
  }

  if (!filePath || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
    return res.end("<h1>404 Not Found</h1>");
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";
  res.writeHead(200, { "Content-Type": contentType });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const pathname = (req.url || "/").split("?")[0];

  if (pathname === "/app/api/handshake") {
    await readBody(req);
    return sendJson(res, 200, {
      ok: true,
      sessionId: "render-session-demo",
      mode: "render_stub"
    });
  }

  if (pathname === "/app/api/token-login") {
    const body = await readBody(req);
    return sendJson(res, 200, {
      ok: false,
      message: "Demo server only: connect real backend/database for account login",
      receivedUser: body.username || body.email || null
    });
  }

  if (pathname === "/app/api/set-language") {
    const body = await readBody(req);
    return sendJson(res, 200, {
      ok: true,
      lang: body.lang || body.language || "ar"
    });
  }

  if (pathname === "/app/api/logout") {
    await readBody(req);
    return sendJson(res, 200, { ok: true });
  }

  return serveStaticFile(req.url || "/", res);
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
