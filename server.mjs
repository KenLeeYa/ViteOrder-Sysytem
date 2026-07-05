import { createServer } from "node:http";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));
const distDir = join(root, "dist");
const dataDir = join(root, "data");
const dataFile = join(dataDir, "vietorder-data.json");
const port = Number(process.env.PORT || 4175);
const host = process.env.HOST || "0.0.0.0";

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

async function readBody(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
}

async function sendJson(response, status, body) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(body));
}

async function loadData() {
  return JSON.parse(await readFile(dataFile, "utf8"));
}

async function saveData(data) {
  await mkdir(dataDir, { recursive: true });
  await writeFile(dataFile, JSON.stringify(data), "utf8");
}

async function serveStatic(request, response) {
  const url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
  const pathname = decodeURIComponent(url.pathname);
  const requestedPath = pathname === "/" ? "/index.html" : pathname;
  const filePath = normalize(join(distDir, requestedPath));
  if (!filePath.startsWith(distDir)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  try {
    const fileStat = await stat(filePath);
    if (!fileStat.isFile()) throw new Error("Not a file");
    response.writeHead(200, {
      "Content-Type": contentTypes[extname(filePath)] || "application/octet-stream",
      "Cache-Control": requestedPath === "/index.html" ? "no-store" : "public, max-age=31536000, immutable",
    });
    response.end(await readFile(filePath));
  } catch {
    response.writeHead(200, {
      "Content-Type": contentTypes[".html"],
      "Cache-Control": "no-store",
    });
    response.end(await readFile(join(distDir, "index.html")));
  }
}

const server = createServer(async (request, response) => {
  if (request.url?.startsWith("/api/print-jobs")) {
    if (request.method === "GET") {
      try {
        const data = await loadData();
        const url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
        const status = url.searchParams.get("status") || "PENDING";
        const jobs = (data.printJobs || []).filter((job) => !status || job.status === status);
        await sendJson(response, 200, jobs);
      } catch {
        await sendJson(response, 404, { error: "No shared data yet" });
      }
      return;
    }

    if (request.method === "PATCH") {
      try {
        const id = decodeURIComponent((request.url || "").split("/").pop() || "");
        const input = JSON.parse(await readBody(request));
        const data = await loadData();
        const job = (data.printJobs || []).find((candidate) => candidate.id === id);
        if (!job) {
          await sendJson(response, 404, { error: "Print job not found" });
          return;
        }
        job.status = input.status === "FAILED" ? "FAILED" : "PRINTED";
        job.error = input.error || undefined;
        job.printedAt = new Date().toISOString();
        await saveData(data);
        await sendJson(response, 200, job);
      } catch {
        await sendJson(response, 400, { error: "Invalid request" });
      }
      return;
    }

    await sendJson(response, 405, { error: "Method not allowed" });
    return;
  }

  if (request.url?.startsWith("/api/data")) {
    if (request.method === "GET") {
      try {
        response.writeHead(200, {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        });
        response.end(await readFile(dataFile, "utf8"));
      } catch {
        await sendJson(response, 404, { error: "No shared data yet" });
      }
      return;
    }

    if (request.method === "PUT") {
      try {
        const body = await readBody(request);
        await saveData(JSON.parse(body));
        await sendJson(response, 200, { ok: true });
      } catch {
        await sendJson(response, 400, { error: "Invalid JSON" });
      }
      return;
    }

    await sendJson(response, 405, { error: "Method not allowed" });
    return;
  }

  await serveStatic(request, response);
});

server.listen(port, host, () => {
  console.log(`VietOrder LAN server running at http://${host}:${port}`);
});
