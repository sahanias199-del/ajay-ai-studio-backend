
const http = require("http");
const fs = require("fs");
const path = require("path");

const server = http.createServer(async (req, res) => {
  console.log("REQUEST URL:", req.url);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, x-app-password");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  if (req.url.split("?")[0] === "/") {
    fs.readFile(path.join(__dirname, "public", "index.html"), (error, html) => {
      if (error) {
        res.writeHead(500, { "Content-Type": "text/plain" });
        return res.end("AJAY AI STUDIO page could not be loaded.");
      }

      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(html);
    });
    return;
  }

  if (req.url === "/api/generate" && req.method === "POST") {
    try {
      if (!process.env.MAGIC_HOUR_API_KEY ||
          !process.env.APP_ACCESS_PASSWORD) {
        throw new Error("Server secrets are not configured");
      }

      if (req.headers["x-app-password"] !== process.env.APP_ACCESS_PASSWORD) {
        res.writeHead(401);
        return res.end(JSON.stringify({ error: "Wrong access password" }));
      }

      let body = "";
      for await (const chunk of req) body += chunk;

      const data = JSON.parse(body);

      if (!data.prompt || data.prompt.length > 2000) {
        res.writeHead(400);
        return res.end(JSON.stringify({ error: "Invalid prompt" }));
      }

      const response = await fetch(
        "https://api.magichour.ai/v1/text-to-video",
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${process.env.MAGIC_HOUR_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            end_seconds: Number(data.duration) || 5,
            style: { prompt: data.prompt },
            aspect_ratio: data.ratio || "9:16",
            audio: false,
            model: "ltx-2.5",
            name: "AJAY AI STUDIO Video",
            resolution: "480p"
          })
        }
      );

      const result = await response.json();
      res.writeHead(response.status, {
        "Content-Type": "application/json"
      });
      return res.end(JSON.stringify(result));

    } catch (error) {
      res.writeHead(500, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ error: error.message }));
    }
  }

  if (req.url.startsWith("/api/status/") && req.method === "GET") {
    try {
      if (!process.env.MAGIC_HOUR_API_KEY ||
          !process.env.APP_ACCESS_PASSWORD) {
        throw new Error("Server secrets are not configured");
      }

      if (req.headers["x-app-password"] !== process.env.APP_ACCESS_PASSWORD) {
        res.writeHead(401, {
          "Content-Type": "application/json"
        });
        return res.end(JSON.stringify({ error: "Wrong access password" }));
      }

      const projectId = decodeURIComponent(
        req.url.split("?")[0].slice("/api/status/".length)
      );

      if (!projectId || projectId.includes("/")) {
        res.writeHead(400, {
          "Content-Type": "application/json"
        });
        return res.end(JSON.stringify({ error: "Invalid project ID" }));
      }

      const response = await fetch(
        "https://api.magichour.ai/v1/video-projects/" +
          encodeURIComponent(projectId),
        {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${process.env.MAGIC_HOUR_API_KEY}`,
            "Accept": "application/json"
          }
        }
      );

      const result = await response.json();

      res.writeHead(response.status, {
        "Content-Type": "application/json"
      });
      return res.end(JSON.stringify(result));

    } catch (error) {
      res.writeHead(500, {
        "Content-Type": "application/json"
      });
      return res.end(JSON.stringify({ error: error.message }));
    }
  }

  res.writeHead(404);
  res.end("Not found: " + req.url);
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log("AJAY AI STUDIO server running on port " + PORT);
});
