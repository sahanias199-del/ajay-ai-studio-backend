const http = require("http");
const fs = require("fs");
const path = require("path");
const { createScenePlan } = require("./cinema");

const MAX_BODY_SIZE = 20 * 1024 * 1024;
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const MAX_STORY_LENGTH = 20000;
const MAX_CHARACTERS = 30;

// SEND JSON RESPONSE
function sendJson(res, status, data) {
  if (res.writableEnded) return;

  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8"
  });

  res.end(JSON.stringify(data));
}

// READ REQUEST BODY
async function readBody(req) {
  let body = "";
  let size = 0;

  for await (const chunk of req) {
    size += chunk.length;

    if (size > MAX_BODY_SIZE) {
      const error = new Error(
        "Request is too large. Use a smaller image."
      );
      error.statusCode = 413;
      throw error;
    }

    body += chunk.toString("utf8");
  }

  if (!body.trim()) {
    const error = new Error("Request body is empty");
    error.statusCode = 400;
    throw error;
  }

  try {
    return JSON.parse(body);
  } catch {
    const error = new Error("Invalid JSON request");
    error.statusCode = 400;
    throw error;
  }
}

// READ MAGIC HOUR API RESPONSE
async function readApiResponse(response) {
  const text = await response.text();

  try {
    return JSON.parse(text);
  } catch {
    return {
      error: text || "Invalid API response"
    };
  }
}

// CHECK APP PASSWORD
function checkAppPassword(req, res) {
  if (!process.env.APP_ACCESS_PASSWORD) {
    sendJson(res, 500, {
      error: "App password is not configured"
    });
    return false;
  }

  if (
    req.headers["x-app-password"] !==
    process.env.APP_ACCESS_PASSWORD
  ) {
    sendJson(res, 401, {
      error: "Wrong access password"
    });
    return false;
  }

  return true;
}

// CHECK MAGIC HOUR CONFIGURATION
function checkMagicHourConfig(res) {
  if (
    !process.env.MAGIC_HOUR_API_KEY ||
    !process.env.APP_ACCESS_PASSWORD
  ) {
    sendJson(res, 500, {
      error: "Server secrets are not configured"
    });
    return false;
  }

  return true;
}

// MAIN SERVER
const server = http.createServer(async (req, res) => {
  console.log("REQUEST URL:", req.url);

  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, OPTIONS"
  );
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, x-app-password"
  );

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  let pathname;

  try {
    pathname = new URL(
      req.url,
      "http://localhost"
    ).pathname;
  } catch {
    return sendJson(res, 400, {
      error: "Invalid request URL"
    });
  }

  // ==========================================
  // CINEMA AI - STORY SCENE PLANNER 5.7
  // No external AI API call or Magic Hour credits
  // ==========================================

  if (
    pathname === "/api/cinema/plan" &&
    req.method === "POST"
  ) {
    try {
      if (!checkAppPassword(req, res)) return;

      const data = await readBody(req);

      if (
        !data ||
        typeof data !== "object" ||
        Array.isArray(data)
      ) {
        return sendJson(res, 400, {
          error: "Invalid Cinema project data"
        });
      }

      if (
        typeof data.story !== "string" ||
        !data.story.trim()
      ) {
        return sendJson(res, 400, {
          error: "Please provide a movie story."
        });
      }

      if (data.story.length > MAX_STORY_LENGTH) {
        return sendJson(res, 400, {
          error: "Story is too long. Maximum 20000 characters."
        });
      }

      const duration = Number(data.durationMinutes);

      if (![1, 2, 5].includes(duration)) {
        return sendJson(res, 400, {
          error: "Movie duration must be 1, 2 or 5 minutes."
        });
      }

      if (
        data.characters !== undefined &&
        !Array.isArray(data.characters)
      ) {
        return sendJson(res, 400, {
          error: "Characters must be provided as a list."
        });
      }

      const characters = data.characters || [];

      if (characters.length > MAX_CHARACTERS) {
        return sendJson(res, 400, {
          error: "Maximum 30 characters are allowed."
        });
      }

      if (
        characters.some(character =>
          !character ||
          typeof character !== "object" ||
          Array.isArray(character)
        )
      ) {
        return sendJson(res, 400, {
          error: "Each character profile must be a valid object."
        });
      }

      const allowedStyles = [
        "3d",
        "3d cartoon",
        "3d cartoon animation",
        "realistic",
        "realistic cinematic"
      ];

      const style = String(data.style || "realistic").trim().toLowerCase();

      if (!allowedStyles.includes(style)) {
        return sendJson(res, 400, {
          error: "Please select a supported movie style."
        });
      }

      const allowedLanguages = [
        "hindi",
        "english",
        "bhojpuri"
      ];

      const language = String(data.language || "hindi").trim().toLowerCase();

      if (!allowedLanguages.includes(language)) {
        return sendJson(res, 400, {
          error: "Please select Hindi, English or Bhojpuri."
        });
      }

      const allowedModes = [
        "story",
        "story-first",
        "character",
        "character-first"
      ];

      const cinemaMode = String(
        data.cinemaMode || data.mode || "story-first"
      ).trim().toLowerCase();

      if (!allowedModes.includes(cinemaMode)) {
        return sendJson(res, 400, {
          error: "Please select Story First or Character First mode."
        });
      }

      const plan = createScenePlan(
        data.story,
        duration,
        characters,
        {
          style,
          language,
          mode: cinemaMode
        }
      );

      return sendJson(res, 200, {
        success: true,
        plan
      });

    } catch (error) {
      console.error("CINEMA PLAN ERROR:", error);

      return sendJson(
        res,
        error.statusCode || 400,
        {
          error: error.message || "Cinema planning failed"
        }
      );
    }
  }

  // ==========================================
  // HOME PAGE
  // ==========================================

  if (
    pathname === "/" &&
    req.method === "GET"
  ) {
    fs.readFile(
      path.join(__dirname, "public", "index.html"),
      (error, html) => {
        if (error) {
          console.error("HOME PAGE ERROR:", error);
          res.writeHead(500);
          return res.end("Page could not be loaded.");
        }

        res.writeHead(200, {
          "Content-Type": "text/html; charset=utf-8"
        });

        res.end(html);
      }
    );

    return;
  }

  // ==========================================
  // GENERATE VIDEO
  // ==========================================

  if (
    pathname === "/api/generate" &&
    req.method === "POST"
  ) {
    try {
      if (!checkMagicHourConfig(res)) return;
      if (!checkAppPassword(req, res)) return;

      const data = await readBody(req);
      const mode = data.mode || "text";

      if (!["text", "image"].includes(mode)) {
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
        duration > 300
      ) {
        return sendJson(res, 400, {
          error: "Duration must be between 1 and 300 seconds"
        });
      }

      const allowedRatios = ["9:16", "16:9", "1:1"];
      const ratio = data.ratio || "9:16";

      if (!allowedRatios.includes(ratio)) {
        return sendJson(res, 400, {
          error: "Aspect ratio must be 9:16, 16:9 or 1:1"
        });
      }

      let response;

      // TEXT TO VIDEO
      if (mode === "text") {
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
            error: "Please upload an image smaller than 10 MB"
          });
        }

        const match = data.imageData.match(
          /^data:(image\/(png|jpeg|jpg|webp));base64,([A-Za-z0-9+/]+={0,2})$/
        );

        if (!match) {
          return sendJson(res, 400, {
            error: "Only PNG, JPG, JPEG and WEBP images are supported"
          });
        }

        const mimeType = match[1];
        const extension =
          match[2] === "jpg" ? "jpeg" : match[2];

        const imageBuffer = Buffer.from(
          match[3],
          "base64"
        );

        if (
          imageBuffer.length === 0 ||
          imageBuffer.length > MAX_IMAGE_SIZE
        ) {
          return sendJson(res, 400, {
            error: "Image must be smaller than 10 MB"
          });
        }

        // GET UPLOAD URL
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

        const uploadResult = await readApiResponse(
          uploadResponse
        );

        if (
          !uploadResponse.ok ||
          !Array.isArray(uploadResult.items) ||
          !uploadResult.items[0]
        ) {
          return sendJson(res, 502, {
            error:
              uploadResult.error?.message ||
              uploadResult.error ||
              "Image upload URL failed"
          });
        }

        const fileInfo = uploadResult.items[0];

        if (
          !fileInfo.upload_url ||
          !fileInfo.file_path
        ) {
          return sendJson(res, 502, {
            error: "Invalid upload information"
          });
        }

        // UPLOAD IMAGE
        const putResponse = await fetch(
          fileInfo.upload_url,
          {
            method: "PUT",
            headers: {
              "Content-Type": mimeType
            },
            body: imageBuffer
          }
        );

        if (!putResponse.ok) {
          return sendJson(res, 502, {
            error: "Image upload failed"
          });
        }

        // CREATE IMAGE VIDEO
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
              aspect_ratio: ratio,
              audio: false,
              model: "ltx-2.5",
              name: "AJAY AI STUDIO Image Video",
              resolution: "480p"
            })
          }
        );
      }

      const result = await readApiResponse(response);

      return sendJson(
        res,
        response.status,
        result
      );

    } catch (error) {
      console.error("GENERATE ERROR:", error);

      return sendJson(
        res,
        error.statusCode || 500,
        {
          error: error.message || "Video generation failed"
        }
      );
    }
  }

  // ==========================================
  // VIDEO STATUS
  // ==========================================

  if (
    pathname.startsWith("/api/status/") &&
    req.method === "GET"
  ) {
    try {
      if (!checkMagicHourConfig(res)) return;
      if (!checkAppPassword(req, res)) return;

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

      return sendJson(
        res,
        response.status,
        result
      );

    } catch (error) {
      console.error("STATUS ERROR:", error);

      return sendJson(res, 500, {
        error: error.message || "Status check failed"
      });
    }
  }

  // ==========================================
  // GET AVAILABLE VOICES
  // ==========================================

  if (
    pathname === "/api/voices" &&
    req.method === "GET"
  ) {
    try {
      if (!checkMagicHourConfig(res)) return;
      if (!checkAppPassword(req, res)) return;

      const response = await fetch(
        "https://api.magichour.ai/v1/voices?limit=100",
        {
          headers: {
            "Authorization":
              `Bearer ${process.env.MAGIC_HOUR_API_KEY}`
          }
        }
      );

      const result = await readApiResponse(response);

      return sendJson(
        res,
        response.status,
        result
      );

    } catch (error) {
      console.error("VOICES ERROR:", error);

      return sendJson(res, 500, {
        error: error.message || "Could not load voices"
      });
    }
  }

  // ==========================================
  // AI VOICE GENERATOR
  // ==========================================

  if (
    pathname === "/api/voice-generate" &&
    req.method === "POST"
  ) {
    try {
      if (!checkMagicHourConfig(res)) return;
      if (!checkAppPassword(req, res)) return;

      const data = await readBody(req);

      if (
        typeof data.text !== "string" ||
        !data.text.trim() ||
        data.text.length > 5000
      ) {
        return sendJson(res, 400, {
          error: "Please enter a valid voice script"
        });
      }

      if (
        typeof data.voiceName !== "string" ||
        !data.voiceName.trim()
      ) {
        return sendJson(res, 400, {
          error: "Please select a voice"
        });
      }

      const response = await fetch(
        "https://api.magichour.ai/v1/ai-voice-generator",
        {
          method: "POST",
          headers: {
            "Authorization":
              `Bearer ${process.env.MAGIC_HOUR_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            style: {
              prompt: data.text.trim(),
              voice_name: data.voiceName.trim()
            },
            name: "AJAY AI STUDIO Voice"
          })
        }
      );

      const result = await readApiResponse(response);

      return sendJson(
        res,
        response.status,
        result
      );

    } catch (error) {
      console.error("VOICE GENERATE ERROR:", error);

      return sendJson(
        res,
        error.statusCode || 500,
        {
          error: error.message || "Voice generation failed"
        }
      );
    }
  }

  // ==========================================
  // VOICE STATUS
  // ==========================================

  if (
    pathname.startsWith("/api/voice-status/") &&
    req.method === "GET"
  ) {
    try {
      if (!checkMagicHourConfig(res)) return;
      if (!checkAppPassword(req, res)) return;

      const id = pathname.split("/").pop();

      if (!id) {
        return sendJson(res, 400, {
          error: "Missing audio ID"
        });
      }

      const response = await fetch(
        `https://api.magichour.ai/v1/audio-projects/${encodeURIComponent(id)}`,
        {
          method: "GET",
          headers: {
            "Authorization":
              `Bearer ${process.env.MAGIC_HOUR_API_KEY}`
          }
        }
      );

      const result = await readApiResponse(response);

      return sendJson(
        res,
        response.status,
        result
      );

    } catch (error) {
      console.error("VOICE STATUS ERROR:", error);

      return sendJson(res, 500, {
        error: error.message || "Voice status failed"
      });
    }
  }

  // ==========================================
  // NOT FOUND
  // ==========================================

  return sendJson(res, 404, {
    error: "Not found"
  });
});

// ==========================================
// START SERVER
// ==========================================

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(
    `AJAY AI STUDIO running on port ${PORT}`
  );
});
