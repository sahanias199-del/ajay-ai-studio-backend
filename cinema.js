
"use strict";

// ============================================
// AJAY AI STUDIO - CINEMA AI 5.4
// Advanced Rule-Based Movie Scene Planner
// No External API - Zero Magic Hour Credits
// ============================================

const PROJECT_NAME = "AJAY AI STUDIO - CINEMA AI";
const VERSION = "5.4";

const ALLOWED_DURATIONS = [1, 2, 5];
const SCENE_DURATION_SECONDS = 6;
const MAX_STORY_LENGTH = 20000;
const MAX_CHARACTERS = 30;

// ============================================
// BASIC HELPERS
// ============================================

function cleanText(value, fallback = "") {
  if (value === null || value === undefined) {
    return fallback;
  }

  return String(value).replace(/\s+/g, " ").trim() || fallback;
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function makeId(value, index) {
  const base = cleanText(value, "character-" + (index + 1))
    .toLowerCase()
    .replace(/[^a-z0-9\u0900-\u097f]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return base || "character-" + (index + 1);
}

// ============================================
// SENTENCE SPLITTER
// ============================================

function splitSentences(text) {
  const source = cleanText(text);

  if (!source) return [];

  const sentences = [];
  let current = "";
  let activeQuote = null;

  const quotePairs = {
    "“": "”",
    "‘": "’",
    "\"": "\"",
    "'": "'",
    "「": "」",
    "『": "』",
    "«": "»"
  };

  const closingQuotes = new Set(Object.values(quotePairs));

  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    current += ch;

    if (activeQuote) {
      if (ch === activeQuote) activeQuote = null;
      continue;
    }

    if (quotePairs[ch]) {
      activeQuote = quotePairs[ch];
      continue;
    }

    if (closingQuotes.has(ch)) continue;

    if (/[.!?।]/u.test(ch)) {
      if (current.trim()) {
        sentences.push(current.trim());
      }

      current = "";
    }
  }

  if (current.trim()) {
    sentences.push(current.trim());
  }

  return sentences;
}

// ============================================
// STORY MOMENT DISTRIBUTION
// ============================================

function createStoryMoments(story, sceneCount) {
  const sentences = splitSentences(story);

  if (!sentences.length) {
    return Array(sceneCount).fill(
      "Visualize the movie story naturally."
    );
  }

  // Break long sentences into smaller story moments.
  const moments = [];

  sentences.forEach(sentence => {
    const parts = sentence.split(
      /(?<=[,;:])\s+/u
    ).filter(Boolean);

    if (parts.length > 1) {
      parts.forEach(part => {
        moments.push(part.trim());
      });
    } else {
      moments.push(sentence);
    }
  });

  // If there are fewer moments than scenes,
  // reuse story moments without inventing events.
  const result = [];

  for (let i = 0; i < sceneCount; i++) {
    const index = Math.min(
      moments.length - 1,
      Math.floor(i * moments.length / sceneCount)
    );

    result.push(
      moments[index] || moments[moments.length - 1]
    );
  }

  return result;
}

// ============================================
// CHARACTER NORMALIZATION
// ============================================

function normalizeCharacters(characters) {
  if (!Array.isArray(characters)) return [];

  return characters.slice(0, MAX_CHARACTERS).map(
    (character, index) => {

      const item = character && typeof character === "object"
        ? character
        : {};

      const name = cleanText(
        item.name,
        "Character " + (index + 1)
      );

      const aliases = Array.isArray(item.aliases)
        ? item.aliases.map(x => cleanText(x)).filter(Boolean)
        : cleanText(item.aliases)
            .split(/[,;|]/)
            .map(x => x.trim())
            .filter(Boolean);

      const age = cleanText(item.age, "Not specified");
      const gender = cleanText(item.gender, "Not specified");
      const face = cleanText(item.face, "Natural facial features");
      const hair = cleanText(item.hair, "Natural hairstyle");

      const clothes = cleanText(
        item.clothes,
        "Clothing as described in the story"
      );

      const personality = cleanText(
        item.personality,
        "As described in the story"
      );

      const appearanceLock = [
        "CHARACTER IDENTITY LOCK: " + name,
        "Age: " + age,
        "Gender: " + gender,
        "Face: " + face,
        "Hair: " + hair,
        "Clothes: " + clothes,
        "Personality: " + personality,
        "Keep exactly the same face, age, hairstyle, clothing design and identity in every scene."
      ].join("; ");

      return {
        id: cleanText(item.id, makeId(name, index)),
        name,
        age,
        gender,
        face,
        hair,
        clothes,
        personality,
        aliases,
        appearanceLock,

        consistencyInstructions:
          "Use exactly the same character identity, face, hairstyle, clothing, age and body proportions in every scene. Never redesign or recast this character."
      };
    }
  );
}

// ============================================
// HINDI AND BHOJPURI CHARACTER ALIASES
// ============================================

const HINDI_NAME_ALIASES = {
  raju: ["राजू", "राजु"],
  raja: ["राजा"],
  radha: ["राधा"],
  sita: ["सीता"],
  geeta: ["गीता"],
  gita: ["गीता"],
  ram: ["राम"],
  shyam: ["श्याम"],
  mohan: ["मोहन"],
  sohan: ["सोहन"],
  amit: ["अमित"],
  ajay: ["अजय"],
  vijay: ["विजय"],
  pooja: ["पूजा"],
  priya: ["प्रिया"],
  mother: ["माँ", "मां", "माता", "अम्मा", "मम्मी"],
  maa: ["माँ", "मां", "अम्मा"],
  mummy: ["मम्मी", "माँ", "मां"],
  papa: ["पापा", "पिताजी", "बाबूजी"],
  father: ["पिता", "पिताजी", "बाबूजी", "पापा"],
  brother: ["भाई", "भैया"],
  sister: ["बहन", "दीदी"],
  son: ["बेटा", "पुत्र"],
  daughter: ["बेटी", "पुत्री"]
};

function getCharacterTerms(character) {
  const terms = [
    character.name,
    ...(character.aliases || [])
  ];

  const lowerName = character.name.toLowerCase();

  if (HINDI_NAME_ALIASES[lowerName]) {
    terms.push(...HINDI_NAME_ALIASES[lowerName]);
  }

  return [...new Set(
    terms.map(x => cleanText(x)).filter(Boolean)
  )];
}

// ============================================
// CHARACTER NAME MATCHING
// ============================================

function containsTerm(text, term) {
  const source = String(text || "").toLocaleLowerCase();
  const target = String(term || "").toLocaleLowerCase();

  if (!target) return false;

  const regex = new RegExp(
    "(^|[^\\p{L}\\p{N}])" +
    escapeRegex(target) +
    "(?=$|[^\\p{L}\\p{N}])",
    "iu"
  );

  return regex.test(source);
}

function findCharactersInScene(sceneText, characters, mode) {
  if (!characters.length) return [];

  if (mode === "character-first") {
    return characters;
  }

  return characters.filter(character =>
    getCharacterTerms(character).some(term =>
      containsTerm(sceneText, term)
    )
  );
}

// ============================================
// LANGUAGE / STYLE / MODE
// ============================================

function getLanguageName(language) {
  const value = cleanText(language, "Hindi").toLowerCase();

  if (value.includes("bhojpuri")) return "Bhojpuri";
  if (value.includes("english")) return "English";

  return "Hindi";
}

function getStyleName(style) {
  const value = cleanText(
    style,
    "Realistic Cinematic"
  ).toLowerCase();

  if (
    value.includes("3d") ||
    value.includes("cartoon")
  ) {
    return "3D Cartoon Animation";
  }

  return "Realistic Cinematic";
}

function getModeName(mode) {
  const value = cleanText(
    mode,
    "story-first"
  ).toLowerCase();

  return value === "character" ||
    value === "character-first"
      ? "character-first"
      : "story-first";
}

// ============================================
// DIALOGUE EXTRACTION
// ============================================

function extractDialogueLines(text) {
  const source = String(text || "");

  const pattern =
    /“([^”]+)”|‘([^’]+)’|"([^"]+)"|'([^']+)'|「([^」]+)」|『([^』]+)』|«([^»]+)»/gu;

  const results = [];
  let match;

  while ((match = pattern.exec(source)) !== null) {
    const spoken = match.slice(1).find(Boolean);

    if (spoken && spoken.trim()) {
      results.push(spoken.trim());
    }
  }

  return results;
}

// ============================================
// DIALOGUE SPEAKER DETECTION
// ============================================

function findDialogueSpeaker(source, dialogue, characters) {
  if (!characters.length) {
    return "Unknown Speaker";
  }

  const position = source.indexOf(dialogue);

  if (position < 0) {
    return "Unknown Speaker";
  }

  const before = source.slice(
    Math.max(0, position - 120),
    position
  );

  const after = source.slice(
    position + dialogue.length,
    position + dialogue.length + 100
  );

  const verbs =
    "(?:ने|बोला|बोली|कहा|पूछा|चिल्लाया|चिल्लाई|बताया|उत्तर दिया|said|asked|replied|shouted|whispered|answered)";

  for (const character of characters) {
    for (const term of getCharacterTerms(character)) {
      const escaped = escapeRegex(term);

      const beforePattern = new RegExp(
        escaped +
        "[\\s\\S]{0,70}" +
        verbs +
        "\\s*$",
        "iu"
      );

      const afterPattern = new RegExp(
        "^\\s*" +
        escaped +
        "\\s*" +
        verbs,
        "iu"
      );

      const directPattern = new RegExp(
        "(?:^|[^\\p{L}\\p{N}])" +
        escaped +
        "\\s+" +
        "(?:said|asked|replied|shouted|whispered)",
        "iu"
      );

      if (
        beforePattern.test(before) ||
        afterPattern.test(after) ||
        directPattern.test(before)
      ) {
        return character.name;
      }
    }
  }

  return "Unknown Speaker";
}

function createDialogueRecords(text, characters) {
  return extractDialogueLines(text).map(dialogue => ({
    speaker: findDialogueSpeaker(
      text,
      dialogue,
      characters
    ),
    text: dialogue,
    type: "dialogue"
  }));
}

function extractDialogue(text) {
  return extractDialogueLines(text).join("\n");
}

// ============================================
// NARRATION
// ============================================

function extractNarration(text) {
  return String(text || "")
    .replace(
      /“[^”]*”|‘[^’]*’|"[^"]*"|'[^']*'|「[^」]*」|『[^』]*』|«[^»]*»/gu,
      ""
    )
    .replace(/\s+/g, " ")
    .trim();
}

// ============================================
// CAMERA SYSTEM
// ============================================

const SHOT_TYPES = [
  "Establishing Wide Shot",
  "Medium Shot",
  "Close-Up",
  "Over-the-Shoulder Shot",
  "Wide Cinematic Shot",
  "Extreme Close-Up",
  "Medium Wide Shot",
  "Character Reaction Shot",
  "Environmental Detail Shot",
  "Cinematic Two-Shot"
];

function getShotType(index) {
  return SHOT_TYPES[index % SHOT_TYPES.length];
}

const CAMERA_ANGLES = [
  "Eye-Level Angle",
  "Low Angle",
  "High Angle",
  "Over-the-Shoulder Angle",
  "Three-Quarter Angle",
  "Dutch Angle",
  "Side Profile Angle"
];

function getCameraAngle(index) {
  return CAMERA_ANGLES[index % CAMERA_ANGLES.length];
}

const CAMERA_MOVEMENTS = [
  "Slow cinematic push-in",
  "Gentle tracking movement",
  "Slow pan across the environment",
  "Stable camera with subtle motion",
  "Smooth side tracking shot",
  "Slow cinematic pull-back",
  "Gentle dolly movement",
  "Natural handheld cinematic movement"
];

function getCameraDirection(index) {
  return CAMERA_MOVEMENTS[index % CAMERA_MOVEMENTS.length];
}

// ============================================
// LIGHTING
// ============================================

function getLighting(index, style) {
  if (style === "3D Cartoon Animation") {
    const cartoon = [
      "Soft colorful studio lighting",
      "Warm animated golden-hour lighting",
      "Bright family-friendly cinematic lighting",
      "Soft dramatic animated lighting"
    ];

    return cartoon[index % cartoon.length];
  }

  const realistic = [
    "Natural cinematic lighting",
    "Soft directional key light",
    "Moody dramatic practical lighting",
    "Warm golden-hour lighting",
    "Soft natural window lighting",
    "Cinematic low-key lighting"
  ];

  return realistic[index % realistic.length];
}

// ============================================
// ENVIRONMENT
// ============================================

function getEnvironment(index, style) {
  if (style === "3D Cartoon Animation") {
    return "Detailed high-quality stylized 3D animated environment, expressive colors, realistic shadows and polished 3D textures.";
  }

  return "Photorealistic real-world environment, natural textures, realistic shadows, cinematic depth of field and believable surroundings.";
}

// ============================================
// FACIAL EXPRESSION
// ============================================

function getExpression(text) {
  const value = String(text || "").toLowerCase();

  if (/रोया|रोई|आँसू|आंसू|दुख|उदास|cry|sad|tears|दुखी/u.test(value)) {
    return "Sad and emotional expression, natural facial movement";
  }

  if (/हँस|हंस|मुस्क|खुश|प्रसन्न|smile|laugh|happy/u.test(value)) {
    return "Warm natural smiling expression";
  }

  if (/गुस्सा|क्रोध|नाराज़|नाराज|angry|furious/u.test(value)) {
    return "Angry and intense expression";
  }

  if (/डर|भय|घबरा|scared|afraid|fear/u.test(value)) {
    return "Fearful and concerned expression";
  }

  return "Natural facial expression matching the story moment";
}

// ============================================
// VISUAL BEATS
// ============================================

const VISUAL_BEATS = [
  "Introduce the story moment with a clear cinematic composition.",
  "Show the main action naturally with attention to body language.",
  "Focus on the character's emotional reaction.",
  "Show important environmental details connected to the story.",
  "Use a cinematic composition that emphasizes the story moment."
];

function getVisualBeat(index) {
  return VISUAL_BEATS[index % VISUAL_BEATS.length];
}

// ============================================
// SCENE ACTION
// ============================================

function getSceneAction(text, beat) {
  const value = cleanText(
    text,
    "Continue the story naturally."
  );

  const action = value.length > 500
    ? value.slice(0, 497) + "..."
    : value;

  return action + " " + beat;
}

// ============================================
// VISUAL PROMPT GENERATOR
// ============================================

function createVisualPrompt(data) {
  const characterDetails = data.characters.length
    ? data.characters.map(character =>
        character.appearanceLock
      ).join("\n")
    : "No registered character is explicitly identified in this scene. Do not introduce unnecessary new characters.";

  return [
    "AJAY AI STUDIO CINEMA AI 5.4",
    "SCENE NUMBER: " + data.sceneNumber,
    "MOVIE STYLE: " + data.style,
    "LANGUAGE: " + data.language,
    "",
    "STORY MOMENT:",
    data.storySegment,
    "",
    "VISUAL DIRECTION:",
    data.visualBeat,
    "",
    "CHARACTER APPEARANCE LOCK:",
    characterDetails,
    "",
    "CAMERA SHOT: " + data.shotType,
    "CAMERA ANGLE: " + data.cameraAngle,
    "CAMERA MOVEMENT: " + data.cameraDirection,
    "LIGHTING: " + data.lighting,
    "ENVIRONMENT: " + data.environment,
    "FACIAL EXPRESSION: " + data.expression,
    "",
    "IMPORTANT INSTRUCTIONS:",
    "Create one coherent cinematic scene.",
    "Keep the story events faithful to the original story.",
    "Do not invent new plot events or dialogue.",
    "Do not translate or invent spoken dialogue.",
    "Keep faces, age, hairstyle, clothes and body proportions consistent.",
    "Maintain visual continuity between connected scenes.",
    "Use natural body movements and realistic expressions.",
    "Avoid subtitles, captions, logos, watermarks and random extra characters.",
    "Use high-quality cinematic composition and detailed visuals."
  ].join("\n");
}

// ============================================
// MAIN CINEMA AI SCENE PLANNER 5.4
// ============================================

function createScenePlan(
  story,
  durationMinutes = 1,
  characters = [],
  options = {}
) {
  if (typeof story !== "string" || !story.trim()) {
    throw new Error("Please provide a movie story.");
  }

  if (story.length > MAX_STORY_LENGTH) {
    throw new Error(
      "Story is too long. Maximum 20000 characters."
    );
  }

  const duration = Number(durationMinutes);

  if (!ALLOWED_DURATIONS.includes(duration)) {
    throw new Error(
      "Movie duration must be 1, 2 or 5 minutes."
    );
  }

  const settings = options && typeof options === "object"
    ? options
    : {};

  const style = getStyleName(settings.style);
  const language = getLanguageName(settings.language);

  const mode = getModeName(
    settings.mode || settings.cinemaMode
  );

  const characterProfiles = normalizeCharacters(characters);

  const totalScenes = duration * 10;
  const totalDurationSeconds = duration * 60;

  const storySegments = createStoryMoments(
    story.trim(),
    totalScenes
  );

  // ========================================
  // BUILD SCENES
  // ========================================

  const scenes = storySegments.map((segment, index) => {
    const sceneNumber = index + 1;

    const startTimeSeconds =
      index * SCENE_DURATION_SECONDS;

    const endTimeSeconds =
      startTimeSeconds + SCENE_DURATION_SECONDS;

    const sceneCharacters = findCharactersInScene(
      segment,
      characterProfiles,
      mode
    );

    const shotType = getShotType(index);
    const cameraAngle = getCameraAngle(index);
    const cameraDirection = getCameraDirection(index);
    const lighting = getLighting(index, style);
    const environment = getEnvironment(index, style);

    const facialExpression = getExpression(segment);
    const visualBeat = getVisualBeat(index);

    const dialogue = extractDialogue(segment);

    const dialogueLines = createDialogueRecords(
      segment,
      characterProfiles
    );

    const narrationText = extractNarration(segment);

    const sceneAction = getSceneAction(
      segment,
      visualBeat
    );

    const visualPrompt = createVisualPrompt({
      sceneNumber,
      style,
      language,
      storySegment: segment,
      visualBeat,
      characters: sceneCharacters,
      shotType,
      cameraAngle,
      cameraDirection,
      lighting,
      environment,
      expression: facialExpression
    });

    return {
      sceneNumber,

      startTimeSeconds,
      endTimeSeconds,
      durationSeconds: SCENE_DURATION_SECONDS,

      // Legacy compatibility
      startTime: startTimeSeconds,
      endTime: endTimeSeconds,
      duration: SCENE_DURATION_SECONDS,

      storySegment: segment,
      description: segment,

      visualBeat,
      sceneAction,

      narrationText,
      dialogue,
      dialogueLines,
      dialogueCount: dialogueLines.length,

      dialogueSpeakers: [
        ...new Set(
          dialogueLines.map(line => line.speaker)
        )
      ],

      dialogueLanguage: language,

      shotType,
      cameraAngle,
      cameraDirection,
      lighting,
      environment,
      facialExpression,
      visualStyle: style,

      charactersInScene: sceneCharacters.map(
        character => character.name
      ),

      characterIdsInScene: sceneCharacters.map(
        character => character.id
      ),

      characterAppearance: sceneCharacters.map(character => ({
        id: character.id,
        name: character.name,
        age: character.age,
        gender: character.gender,
        face: character.face,
        hair: character.hair,
        clothes: character.clothes,
        personality: character.personality,
        appearanceLock: character.appearanceLock,
        consistencyInstructions:
          character.consistencyInstructions
      })),

      maintainCharacterConsistency: true,

      continuityInstructions:
        "Maintain the same character identity, face, hairstyle, clothes, age, body proportions, environment and visual style across connected scenes.",

      visualPrompt
    };
  });

  // ========================================
  // FINAL PROJECT RESPONSE
  // ========================================

  const totalDialogues = scenes.reduce(
    (total, scene) => total + scene.dialogueCount,
    0
  );

  return {
    projectName: PROJECT_NAME,
    project: PROJECT_NAME,
    version: VERSION,

    cinemaMode: mode,
    mode,

    durationMinutes: duration,
    totalDurationSeconds,
    sceneDurationSeconds: SCENE_DURATION_SECONDS,
    totalScenes,

    movieStyle: style,
    style,

    dialogueLanguage: language,
    language,

    characters: characterProfiles,
    characterCount: characterProfiles.length,

    scenes,

    summary: {
      version: VERSION,
      visualStyle: style,
      dialogueLanguage: language,

      planningMode:
        mode === "character-first"
          ? "Character First"
          : "Story First",

      totalScenes,
      totalDurationSeconds,
      totalCharacters: characterProfiles.length,
      totalDialogues
    },

    generationType: "rule-based-scene-planning",
    externalApiUsed: false,
    creditsUsed: 0
  };
}

// ============================================
// EXPORT
// ============================================

module.exports = {
  createScenePlan
};
