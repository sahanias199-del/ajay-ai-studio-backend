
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

  if (req.url.split("?")[0] === "/api/generate" && req.method === "POST") {
    try {
      if (!process.env.MAGIC_HOUR_API_KEY ||
          !process.env.APP_ACCESS_PASSWORD) {
        throw new Error("Server secrets are not configured");
      }

      if (req.headers["x-app-password"] !== process.env.APP_ACCESS_PASSWORD) {
        res.writeHead(401, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ error: "Wrong access password" }));
      }

      let body = "";
      for await (const chunk of req) body += chunk;

      const data = JSON.parse(body);
      const mode = data.mode || "text";

      if (mode !== "text" && mode !== "image") {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ error: "Invalid video mode" }));
      }

      if (typeof data.prompt !== "string" ||
          !data.prompt.trim() || data.prompt.length > 2000) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ error: "Invalid prompt" }));
      }

      let response;

      if (mode === "text") {
        response = await fetch(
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
      } else {
        if (!data.imageData) {
          res.writeHead(400, { "Content-Type": "application/json" });
          return res.end(JSON.stringify({ error: "Please upload an image" }));
        }

        const match = data.imageData.match(
          /^data:(image\/(png|jpeg|webp));base64,(.+)$/
        );

        if (!match) {
          throw new Error("Please upload a PNG, JPG or WEBP image");
        }

        const mimeType = match[1];
        const extension = match[2];
        const imageBuffer = Buffer.from(match[3], "base64");

        if (imageBuffer.length > 10 * 1024 * 1024) {
          throw new Error("Image must be smaller than 10 MB");
        }

        const uploadResponse = await fetch(
          "https://api.magichour.ai/v1/files/upload-urls",
          {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${process.env.MAGIC_HOUR_API_KEY}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              items: [{ type: "image", extension: extension }]
            })
          }
        );

        const uploadResult = await uploadResponse.json();

        if (!uploadResponse.ok ||
            !Array.isArray(uploadResult.items) ||
            !uploadResult.items[0]) {
          throw new Error("Image upload URL could not be created");
        }

        const fileInfo = uploadResult.items[0];
        const uploadUrl = fileInfo.upload_url;
        const filePath = fileInfo.file_path;

        if (!uploadUrl || !filePath) {
          throw new Error("Invalid image upload information");
        }

        const putResponse = await fetch(uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": mimeType },
          body: imageBuffer
        });

        if (!putResponse.ok) {
          throw new Error("Image upload failed");
        }

        response = await fetch(
          "https://api.magichour.ai/v1/image-to-video",
          {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${process.env.MAGIC_HOUR_API_KEY}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              assets: { image_file_path: filePath },
              end_seconds: Number(data.duration) || 5,
              style: { prompt: data.prompt },
              audio: false,
              model: "ltx-2.5",
              name: "AJAY AI STUDIO Image Video",
              resolution: "480p"
            })
          }
        );
      }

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
      if (req.headers["x-app-password"] !== process.env.APP_ACCESS_PASSWORD) {
        res.writeHead(401, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ error: "Wrong access password" }));
      }

      const id = req.url.split("?")[0].split("/").pop();

      if (!id) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ error: "Missing video ID" }));
      }

      const response = await fetch(
        `https://api.magichour.ai/v1/video-projects/${encodeURIComponent(id)}`,
        {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${process.env.MAGIC_HOUR_API_KEY}`
          }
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

  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error: "Not found" }));
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`AJAY AI STUDIO running on port ${PORT}`);
});
