// Minimal web UI server for VeriTau — Node built-ins only, no dependencies.
// Serves public/index.html and POST /api/evidence { question }.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { runEvidenceAgent } from "./agent.mjs";

const PORT = Number(process.env.PORT || 8080);

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/index.html")) {
    const html = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
    return;
  }
  if (req.method === "POST" && url.pathname === "/api/evidence") {
    let body = "";
    req.on("data", (c) => { body += c; if (body.length > 20000) req.destroy(); });
    req.on("end", async () => {
      try {
        const { question } = JSON.parse(body || "{}");
        if (!question || typeof question !== "string") throw new Error("Provide { question }");
        const report = await runEvidenceAgent(question);
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(report));
      } catch (e) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: e.message }));
      }
    });
    return;
  }
  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error: "not found" }));
});

server.listen(PORT, () => console.log(`VeriTau UI: http://localhost:${PORT}`));
