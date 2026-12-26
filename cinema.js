
"use strict";

// ============================================
// AJAY AI STUDIO - CINEMA AI 5.3
// Advanced Rule-Based Movie Scene Planner
// No external API and no Magic Hour credits
// ============================================

const PROJECT_NAME = "AJAY AI STUDIO - CINEMA AI";
const VERSION = "5.3";
const ALLOWED_DURATIONS = [1, 2, 5];
const SCENE_DURATION_SECONDS = 6;
const MAX_STORY_LENGTH = 20000;
const MAX_CHARACTERS = 30;

// ============================================
// BASIC HELPERS
// ============================================

function cleanText(value, fallback = "") {
  if (value === null || value === undefined) return fallback;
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
// STORY SENTENCE SPLITTER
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
      if (current.trim()) sentences.push(current.trim());
      current = "";
    }
  }

  if (current.trim()) sentences.push(current.trim());

  return sentences;
}

// ============================================
// STORY TO SCENES
// ============================================

function splitStory(story, sceneCount) {
  const sentences = splitSentences(story);

  if (!sentences.length) {
    return Array(sceneCount).fill("");
  }

  const buckets = Array.from(
    { length: sceneCount },
    () => []
  );

  sentences.forEach((sentence, index) => {
    const bucketIndex = Math.min(
      sceneCount - 1,
      Math.floor(index * sceneCount / sentences.length)
    );

    buckets[bucketIndex].push(sentence);
  });

  if (sentences.length < sceneCount) {
    const result = Array(sceneCount).fill("");

    sentences.forEach((sentence, index) => {
      const bucketIndex = Math.min(
        sceneCount - 1,
        Math.floor(index * sceneCount / sentences.length)
      );

      result[bucketIndex] = sentence;
    });

    return result;
  }

  return buckets.map(bucket => bucket.join(" "));
}

// ============================================
// CHARACTER NORMALIZATION
// ============================================

function normalizeCharacters(characters) {
  if (!Array.isArray(characters)) return [];

  return characters.slice(0, MAX_CHARACTERS).map((character, index) => {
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

      appearanceLock: [
        "CHARACTER IDENTITY LOCK: " + name,
        "Age: " + age,
        "Gender: " + gender,
        "Face: " + face,
        "Hair: " + hair,
        "Clothes: " + clothes,
        "Personality: " + personality,
        "Keep the same face, age, hairstyle, clothing design and identity in every scene."
      ].join("; "),

      consistencyInstructions:
        "Use the same character identity and appearance in every scene. Do not redesign, recast or change this character."
    };
  });
}

// ============================================
// HINDI CHARACTER ALIASES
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
  maa: ["माँ", "मां"],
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

// ============================================
// FIND CHARACTERS IN SCENE
// ============================================

function findCharactersInScene(sceneText, characters, mode) {
  if (!characters.length) return [];

  if (mode === "character-first" || mode === "character") {
    return characters;
  }

  const matched = characters.filter(character =>
    getCharacterTerms(character).some(term =>
      containsTerm(sceneText, term)
    )
  );

  if (!matched.length && characters.length === 1) {
    return characters;
  }

  return matched;
}

// ============================================
// LANGUAGE / STYLE / MODE
// ============================================

function getLanguageName(language) {
  const value = cleanText(language, "Hindi").toLowerCase();

  if (value === "bhojpuri") return "Bhojpuri";
  if (value === "english") return "English";

  return "Hindi";
}

function getStyleName(style) {
  const value = cleanText(
    style,
    "Realistic Cinematic"
  ).toLowerCase();

  if (
    value === "3d" ||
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

function findDialogueSpeaker(
  source,
  dialogue,
  characters
) {
  if (!characters.length) return "Unknown Speaker";

  const position = source.indexOf(dialogue);

  if (position < 0) return "Unknown Speaker";

  // Look near the quoted dialogue for a speaker name.
  const before = source.slice(
    Math.max(0, position - 120),
    position
  );

  const after = source.slice(
    position + dialogue.length,
    position + dialogue.length + 100
  );

  const patterns = [
    /(?:ने|का|की|के|said|asked|replied|shouted|whispered|बोला|बोली|कहा|पूछा|चिल्लाया|चिल्लाई)\s*$/iu,
    /^\s*(?:ने|का|की|के|said|asked|replied|shouted|whispered|बोला|बोली|कहा|पूछा)/iu
  ];

  for (const character of characters) {
    for (const term of getCharacterTerms(character)) {
      const escaped = escapeRegex(term);

      const beforePattern = new RegExp(
        escaped + "[\\s\\S]{0,70}" + patterns[0].source,
        "iu"
      );

      const afterPattern = new RegExp(
        "^\\s*" + escaped + "[\\s\\S]{0,70}" +
        "(?:ने|बोला|बोली|कहा|said|replied)",
        "iu"
      );

      if (
        beforePattern.test(before) ||
        afterPattern.test(after)
      ) {
        return character.name;
      }

      // Direct attribution: Character Name said
      const directPattern = new RegExp(
        "(?:^|[^\\p{L}\\p{N}])" +
        escaped +
        "\\s+(?:said|asked|replied|shouted|whispered|बोला|बोली|कहा|पूछा)",
        "iu"
      );

      if (directPattern.test(before)) {
        return character.name;
      }
    }
  }

  return "Unknown Speaker";
}

function createDialogueRecords(text, characters) {
  const dialogues = extractDialogueLines(text);

  return dialogues.map(dialogue => ({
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

function getShotType(index) {
  const shots = [
    "Establishing Wide Shot",
    "Medium Shot",
    "Close-Up",
    "Over-the-Shoulder Shot",
    "Wide Cinematic Shot"
  ];

  return shots[index % shots.length];
}

function getCameraAngle(index) {
  const angles = [
    "Eye-Level Angle",
    "Low Angle",
    "High Angle",
    "Over-the-Shoulder Angle",
    "Three-Quarter Angle"
  ];

  return angles[index % angles.length];
}

function getCameraDirection(index) {
  const movements = [
    "Slow cinematic push-in",
    "Gentle tracking movement",
    "Slow pan across the environment",
    "Stable camera with subtle motion",
    "Smooth side tracking shot"
  ];

  return movements[index % movements.length];
}

// ============================================
// LIGHTING
// ============================================

function getLighting(index, style) {
  if (style === "3D Cartoon Animation") {
    const cartoon = [
      "Soft colorful studio lighting",
      "Warm animated golden-hour lighting",
      "Bright family-friendly cinematic lighting"
    ];

    return cartoon[index % cartoon.length];
  }

  const realistic = [
    "Natural cinematic lighting",
    "Soft directional key light",
    "Moody dramatic practical lighting",
    "Warm golden-hour lighting"
  ];

  return realistic[index % realistic.length];
}

// ============================================
// ENVIRONMENT
// ============================================

function getEnvironment(index, style) {
  if (style === "3D Cartoon Animation") {
    return "Detailed stylized animated environment, expressive colors and polished 3D textures";
  }

  return "Believable detailed real-world environment with cinematic depth and natural textures";
}

// ============================================
// FACIAL EXPRESSION
// ============================================

function getExpression(text) {
  const value = String(text || "").toLowerCase();

  if (/रोया|रोई|आँसू|आंसू|दुख|उदास|cry|sad|tears|दुखी/u.test(value)) {
    return "Sad, emotional expression";
  }

  if (/हँस|हंस|मुस्क|खुश|प्रसन्न|smile|laugh|happy/u.test(value)) {
    return "Warm, natural smiling expression";
  }

  if (/गुस्सा|क्रोध|नाराज़|नाराज|angry|furious/u.test(value)) {
    return "Angry, intense expression";
  }

  if (/डर|भय|घबरा|scared|afraid|fear/u.test(value)) {
    return "Fearful, concerned expression";
  }

  return "Natural expression matching the story moment";
}

// ============================================
// SCENE ACTION
// ============================================

function getSceneAction(text) {
  const value = cleanText(
    text,
    "The characters continue the story naturally."
  );

  return value.length > 500
    ? value.slice(0, 497) + "..."
    : value;
}

// ============================================
// VISUAL PROMPT GENERATOR
// ============================================

function createVisualPrompt(data) {
  const characterDetails = data.characters.length
    ? data.characters.map(
        character => character.appearanceLock
      ).join("\n")
    : "No registered character is explicitly identified in this scene. Keep visible people consistent with the story.";

  return [
    "AJAY AI STUDIO CINEMA AI 5.3 - SCENE " + data.sceneNumber,
    "Visual style: " + data.style + ".",
    "Create one coherent cinematic scene based only on this story moment:",
    data.storySegment || "Continue the story naturally.",
    "Characters and appearance locks:",
    characterDetails,
    "Shot type: " + data.shotType + ".",
    "Camera angle: " + data.cameraAngle + ".",
    "Camera movement: " + data.cameraDirection + ".",
    "Lighting: " + data.lighting + ".",
    "Environment: " + data.environment + ".",
    "Facial expression: " + data.expression + ".",
    "Dialogue language: " + data.language + ".",
    "Do not translate or invent dialogue.",
    "Maintain visual continuity between scenes.",
    "Keep character faces, age, hair, clothing and body proportions consistent.",
    "Avoid subtitles, captions, logos, watermarks and random extra characters unless required by the story."
  ].join("\n");
}

// ============================================
// MAIN CINEMA AI SCENE PLANNER 5.3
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

  const storySegments = splitStory(
    story.trim(),
    totalScenes
  );

  // ========================================
  // BUILD EACH SCENE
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
    const dialogue = extractDialogue(segment);
    const dialogueLines = createDialogueRecords(
      segment,
      characterProfiles
    );
    const narrationText = extractNarration(segment);
    const sceneAction = getSceneAction(segment);

    const visualPrompt = createVisualPrompt({
      style,
      storySegment: segment,
      characters: sceneCharacters,
      cameraAngle,
      cameraDirection,
      shotType,
      lighting,
      environment,
      expression: facialExpression,
      language,
      sceneNumber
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

      // Narration and dialogue are separate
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
      sceneAction,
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
      totalDialogues: scenes.reduce(
        (total, scene) => total + scene.dialogueCount,
        0
      )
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
