
const http = require("http");
const fs = require("fs");
const path = require("path");

const MAX_BODY_SIZE = 15 * 1024 * 1024;
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

function sendJson(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8"
  });
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  let body = "";
  let size = 0;

  for await (const chunk of req) {
    size += chunk.length;

    if (size > MAX_BODY_SIZE) {
      throw new Error("Request is too large. Please use a smaller image.");
    }

    body += chunk.toString("utf8");
  }

  return JSON.parse(body);
}

async function readApiResponse(response) {
  const text = await response.text();

  try {
    return JSON.parse(text);
  } catch {
    return { error: text || "Invalid API response" };
  }
}

const server = http.createServer(async (req, res) => {
  console.log("REQUEST URL:", req.url);

  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, x-app-password"
  );

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  const pathname = new URL(
    req.url,
    "http://localhost"
  ).pathname;

  // HOME PAGE
  if (pathname === "/" && req.method === "GET") {
    fs.readFile(
      path.join(__dirname, "public", "index.html"),
      (error, html) => {
        if (error) {
          res.writeHead(500, {
            "Content-Type": "text/plain"
          });
          return res.end("AJAY AI STUDIO page could not be loaded.");
        }

        res.writeHead(200, {
          "Content-Type": "text/html; charset=utf-8"
        });

        res.end(html);
      }
    );

    return;
  }

  // TEXT TO VIDEO + IMAGE TO VIDEO
  if (pathname === "/api/generate" && req.method === "POST") {
    try {
      if (
        !process.env.MAGIC_HOUR_API_KEY ||
        !process.env.APP_ACCESS_PASSWORD
      ) {
        return sendJson(res, 500, {
          error: "Server secrets are not configured"
        });
      }

      if (
        req.headers["x-app-password"] !==
        process.env.APP_ACCESS_PASSWORD
      ) {
        return sendJson(res, 401, {
          error: "Wrong access password"
        });
      }

      const data = await readBody(req);

      const mode = data.mode || "text";

      if (mode !== "text" && mode !== "image") {
        return sendJson(res, 400, {
          error: "Invalid video mode"
        });
      }

      if (
        typeof data.prompt !== "string" ||
        !data.prompt.trim() ||
        data.prompt.length > 2000
      ) {
        return sendJson(res, 400, {
          error: "Please enter a valid video description"
        });
      }

      const duration = Number(data.duration) || 5;

      if (
        !Number.isInteger(duration) ||
        duration < 1 ||
        duration > 10
      ) {
        return sendJson(res, 400, {
          error: "Video duration must be between 1 and 10 seconds"
        });
      }

      let response;

      // TEXT TO VIDEO
      if (mode === "text") {
        const ratio = ["9:16", "16:9", "1:1"].includes(data.ratio)
          ? data.ratio
          : "9:16";

        response = await fetch(
          "https://api.magichour.ai/v1/text-to-video",
          {
            method: "POST",
            headers: {
              "Authorization":
                `Bearer ${process.env.MAGIC_HOUR_API_KEY}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              end_seconds: duration,
              style: {
                prompt: data.prompt.trim()
              },
              aspect_ratio: ratio,
              audio: false,
              model: "ltx-2.5",
              name: "AJAY AI STUDIO Video",
              resolution: "480p"
            })
          }
        );
      }

      // IMAGE TO VIDEO
      else {
        if (
          typeof data.imageData !== "string" ||
          data.imageData.length > 14 * 1024 * 1024
        ) {
          return sendJson(res, 400, {
            error: "Please upload a valid image smaller than 10 MB"
          });
        }

        const match = data.imageData.match(
          /^data:(image\/(png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/
        );

        if (!match) {
          return sendJson(res, 400, {
            error: "Please upload a PNG, JPG or WEBP image"
          });
        }

        const mimeType = match[1];
        const extension = match[2];

        const imageBuffer = Buffer.from(match[3], "base64");

        if (
          imageBuffer.length === 0 ||
          imageBuffer.length > MAX_IMAGE_SIZE
        ) {
          return sendJson(res, 400, {
            error: "Image must be smaller than 10 MB"
          });
        }

        // REQUEST UPLOAD URL
        const uploadResponse = await fetch(
          "https://api.magichour.ai/v1/files/upload-urls",
          {
            method: "POST",
            headers: {
              "Authorization":
                `Bearer ${process.env.MAGIC_HOUR_API_KEY}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              items: [
                {
                  type: "image",
                  extension: extension
                }
              ]
            })
          }
        );

        const uploadResult = await readApiResponse(uploadResponse);

        if (
          !uploadResponse.ok ||
          !Array.isArray(uploadResult.items) ||
          !uploadResult.items[0]
        ) {
          return sendJson(res, uploadResponse.status || 502, {
            error:
              uploadResult.error ||
              "Image upload URL could not be created"
          });
        }

        const fileInfo = uploadResult.items[0];

        if (!fileInfo.upload_url || !fileInfo.file_path) {
          return sendJson(res, 502, {
            error: "Invalid image upload information"
          });
        }

        // UPLOAD IMAGE
        const putResponse = await fetch(fileInfo.upload_url, {
          method: "PUT",
          headers: {
            "Content-Type": mimeType
          },
          body: imageBuffer
        });

        if (!putResponse.ok) {
          return sendJson(res, 502, {
            error: "Image upload failed"
          });
        }

        // GENERATE VIDEO
        response = await fetch(
          "https://api.magichour.ai/v1/image-to-video",
          {
            method: "POST",
            headers: {
              "Authorization":
                `Bearer ${process.env.MAGIC_HOUR_API_KEY}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              assets: {
                image_file_path: fileInfo.file_path
              },
              end_seconds: duration,
              style: {
                prompt: data.prompt.trim()
              },
              audio: false,
              model: "ltx-2.5",
              name: "AJAY AI STUDIO Image Video",
              resolution: "480p"
            })
          }
        );
      }

      const result = await readApiResponse(response);

      return sendJson(res, response.status, result);

    } catch (error) {
      console.error("GENERATE ERROR:", error);

      return sendJson(res, 500, {
        error: error.message || "Video generation failed"
      });
    }
  }

  // VIDEO STATUS
  if (
    pathname.startsWith("/api/status/") &&
    req.method === "GET"
  ) {
    try {
      if (
        !process.env.MAGIC_HOUR_API_KEY ||
        !process.env.APP_ACCESS_PASSWORD
      ) {
        return sendJson(res, 500, {
          error: "Server secrets are not configured"
        });
      }

      if (
        req.headers["x-app-password"] !==
        process.env.APP_ACCESS_PASSWORD
      ) {
        return sendJson(res, 401, {
          error: "Wrong access password"
        });
      }

      const id = pathname.split("/").pop();

      if (!id) {
        return sendJson(res, 400, {
          error: "Missing video ID"
        });
      }

      const response = await fetch(
        `https://api.magichour.ai/v1/video-projects/${encodeURIComponent(id)}`,
        {
          method: "GET",
          headers: {
            "Authorization":
              `Bearer ${process.env.MAGIC_HOUR_API_KEY}`
          }
        }
      );

      const result = await readApiResponse(response);

      return sendJson(res, response.status, result);

    } catch (error) {
      console.error("STATUS ERROR:", error);

      return sendJson(res, 500, {
        error: error.message || "Video status check failed"
      });
    }
  }

  return sendJson(res, 404, {
    error: "Not found"
  });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`AJAY AI STUDIO running on port ${PORT}`);
});
