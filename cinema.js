
"use strict";

// ============================================
// AJAY AI STUDIO - CINEMA AI 5.2
// Rule-Based Movie Scene Planner
// No external API calls
// No server startup
// No API credits used
// ============================================


// --------------------------------------------
// BASIC SETTINGS
// --------------------------------------------

const PROJECT_NAME = "AJAY AI STUDIO - CINEMA AI";

const ALLOWED_DURATIONS = [1, 2, 5];

const SCENE_DURATION = 6;


// --------------------------------------------
// TEXT HELPERS
// --------------------------------------------

function cleanText(value, fallback = "") {
  if (typeof value !== "string") {
    return fallback;
  }

  return value.trim();
}


function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}


function makeId(value, index) {
  const base = cleanText(value, "character")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return (base || "character") + "-" + (index + 1);
}


function splitSentences(story) {
  return cleanText(story)
    .replace(/\r/g, " ")
    .split(/(?<=[.!?।])\s+|\n+/)
    .map(item => item.trim())
    .filter(Boolean);
}


function splitStory(story, sceneCount) {
  const sentences = splitSentences(story);

  if (sentences.length === 0) {
    return Array.from(
      { length: sceneCount },
      () => ""
    );
  }

  const scenes = Array.from(
    { length: sceneCount },
    () => []
  );

  sentences.forEach((sentence, index) => {
    const sceneIndex = Math.min(
      Math.floor(index * sceneCount / sentences.length),
      sceneCount - 1
    );

    scenes[sceneIndex].push(sentence);
  });

  return scenes.map((items, index) => {
    if (items.length > 0) {
      return items.join(" ");
    }

    return "";
  });
}


// --------------------------------------------
// CHARACTER HELPERS
// --------------------------------------------

function createCharacterProfiles(characters) {
  if (!Array.isArray(characters)) {
    return [];
  }

  return characters
    .filter(character => {
      return character &&
        typeof character === "object" &&
        cleanText(character.name);
    })
    .map((character, index) => {
      const name = cleanText(character.name);

      const age = cleanText(character.age, "Not specified");
      const gender = cleanText(character.gender, "Not specified");
      const face = cleanText(character.face, "Not specified");
      const hair = cleanText(character.hair, "Not specified");
      const clothes = cleanText(character.clothes, "Not specified");
      const personality = cleanText(
        character.personality,
        "Not specified"
      );

      const visualIdentityPrompt = [
        "Character name: " + name,
        "Age: " + age,
        "Gender: " + gender,
        "Face: " + face,
        "Hair: " + hair,
        "Clothing: " + clothes,
        "Personality: " + personality
      ].join(". ");

      return {
        id: cleanText(character.id) || makeId(name, index),
        name,
        age,
        gender,
        face,
        hair,
        clothes,
        personality,

        appearanceLock: true,
        identityLock: true,
        consistencyPriority: "HIGH",

        visualIdentityPrompt,

        consistencyInstructions:
          "Keep the same character identity in every scene. " +
          "Maintain the same face shape, facial features, hairstyle, " +
          "hair color, age, body appearance and clothing. " +
          "Do not randomly redesign this character."
      };
    });
}


// --------------------------------------------
// CHARACTER DETECTION
// --------------------------------------------

function findCharactersInScene(sceneText, characters, mode) {
  if (!Array.isArray(characters) || characters.length === 0) {
    return [];
  }

  if (mode === "character-first") {
    return characters;
  }

  const text = cleanText(sceneText).toLowerCase();

  const found = characters.filter(character => {
    const name = cleanText(character.name);

    if (!name) {
      return false;
    }

    const pattern = new RegExp(
      "(^|[^\\p{L}\\p{N}])" +
      escapeRegex(name.toLowerCase()) +
      "($|[^\\p{L}\\p{N}])",
      "iu"
    );

    return pattern.test(text);
  });

  // If only one character exists, use that character
  // even when the story does not repeat the name.
  if (found.length === 0 && characters.length === 1) {
    return characters;
  }

  return found;
}


// --------------------------------------------
// LANGUAGE HELPERS
// --------------------------------------------

function getLanguageName(language) {
  const value = cleanText(language).toLowerCase();

  if (value === "hindi") return "Hindi";
  if (value === "bhojpuri") return "Bhojpuri";
  if (value === "english") return "English";

  return "Hindi";
}


// --------------------------------------------
// SCENE HELPERS
// --------------------------------------------

function getShotType(index) {
  const shots = [
    "Establishing Wide Shot",
    "Medium Shot",
    "Close-Up Shot",
    "Over-the-Shoulder Shot",
    "Tracking Shot",
    "Emotional Close-Up",
    "Wide Cinematic Shot",
    "Low Angle Shot",
    "Side Profile Shot",
    "Final Cinematic Shot"
  ];

  return shots[index % shots.length];
}


function getCameraAngle(index) {
  const angles = [
    "Eye Level",
    "Low Angle",
    "High Angle",
    "Close-Up",
    "Wide Angle",
    "Over-the-Shoulder"
  ];

  return angles[index % angles.length];
}


function getLighting(style, index) {
  if (style === "3D Cartoon") {
    const lighting = [
      "Soft colorful lighting",
      "Warm cartoon lighting",
      "Bright cinematic lighting",
      "Soft studio lighting"
    ];

    return lighting[index % lighting.length];
  }

  const lighting = [
    "Natural cinematic lighting",
    "Soft dramatic lighting",
    "Warm golden hour lighting",
    "Moody cinematic lighting",
    "Low-key dramatic lighting",
    "Realistic ambient lighting"
  ];

  return lighting[index % lighting.length];
}


function getEnvironment(style) {
  if (style === "3D Cartoon") {
    return "Detailed 3D animated environment";
  }

  return "Photorealistic cinematic environment";
}


function getExpression(sceneText) {
  const text = cleanText(sceneText).toLowerCase();

  if (/रो|दुख|आंसू|आँसू|sad|cry|tears|pain/.test(text)) {
    return "Sad and emotional expression";
  }

  if (/हंस|खुश|मुस्कान|smile|happy|laugh/.test(text)) {
    return "Happy and natural smile";
  }

  if (/गुस्सा|क्रोध|angry|anger/.test(text)) {
    return "Angry facial expression";
  }

  if (/डर|भय|डरावना|fear|scared/.test(text)) {
    return "Fearful expression";
  }

  return "Natural expressive face";
}


function getSceneAction(sceneText) {
  if (!cleanText(sceneText)) {
    return "Continue the visual storytelling naturally.";
  }

  return cleanText(sceneText);
}


// --------------------------------------------
// VISUAL PROMPT GENERATOR
// --------------------------------------------

function createVisualPrompt(data) {
  const characterDescriptions = data.characters.map(character => {
    return character.visualIdentityPrompt;
  });

  const characterText = characterDescriptions.length
    ? characterDescriptions.join(". ")
    : "Use suitable characters according to the story.";

  return [
    data.style + " visual style.",
    "Scene " + data.sceneNumber + ".",
    "Story: " + data.storySegment,
    "Characters: " + characterText,
    "Action: " + data.sceneAction,
    "Camera: " + data.cameraAngle,
    "Shot: " + data.shotType,
    "Lighting: " + data.lighting,
    "Environment: " + data.environment,
    "Expression: " + data.facialExpression,
    "Language: " + data.language,
    "Maintain the same character identity and appearance.",
    "Maintain visual continuity between scenes.",
    "High quality cinematic composition.",
    "No random changes to character faces or clothes."
  ].join(" ");
}


// --------------------------------------------
// MAIN CINEMA SCENE PLANNER
// --------------------------------------------

function createScenePlan(
  story,
  durationMinutes = 1,
  characters = [],
  options = {}
) {
  const cleanStory = cleanText(story);

  if (!cleanStory) {
    throw new Error("Please enter your story before creating a scene plan.");
  }

  const duration = Number(durationMinutes);

  if (!ALLOWED_DURATIONS.includes(duration)) {
    throw new Error("Duration must be 1, 2, or 5 minutes.");
  }

  const settings = options && typeof options === "object"
    ? options
    : {};

  const style = cleanText(
    settings.style,
    "Realistic Cinematic"
  );

  const language = getLanguageName(settings.language);

  const modeValue = cleanText(
    settings.mode,
    "story-first"
  ).toLowerCase();

  const mode = modeValue === "character-first"
    ? "character-first"
    : "story-first";

  const totalScenes = duration * 10;

  const characterProfiles = createCharacterProfiles(characters);

  const storyParts = splitStory(
    cleanStory,
    totalScenes
  );

  const scenes = [];

  for (let index = 0; index < totalScenes; index++) {
    const sceneNumber = index + 1;

    const startTime = index * SCENE_DURATION;
    const endTime = startTime + SCENE_DURATION;

    const storySegment = storyParts[index] ||
      "Continue the story naturally from the previous scene.";

    const charactersInScene = findCharactersInScene(
      storySegment,
      characterProfiles,
      mode
    );

    const characterIdsInScene = charactersInScene.map(
      character => character.id
    );

    const characterAppearance = charactersInScene.map(
      character => ({
        id: character.id,
        name: character.name,
        age: character.age,
        gender: character.gender,
        face: character.face,
        hair: character.hair,
        clothes: character.clothes,
        personality: character.personality,
        appearanceLock: true,
        visualIdentityPrompt: character.visualIdentityPrompt
      })
    );

    const sceneAction = getSceneAction(storySegment);

    const scene = {
      sceneNumber,

      title: "Scene " + sceneNumber,

      duration: SCENE_DURATION,

      startTime,
      endTime,

      shotType: getShotType(index),

      storySegment,

      description: storySegment,

      dialogueLanguage: language,

      dialogue: "",

      narrationText: storySegment,

      charactersInScene: charactersInScene.map(
        character => character.name
      ),

      characterIdsInScene,

      characterAppearance,

      cameraAngle: getCameraAngle(index),

      cameraDirection: "Natural cinematic camera movement",

      lighting: getLighting(style, index),

      environment: getEnvironment(style),

      facialExpression: getExpression(storySegment),

      sceneAction,

      visualStyle: style,

      visualPrompt: "",

      maintainCharacterConsistency: true,

      maintainVisualContinuity: true,

      consistencyInstructions:
        "Maintain the same character face, age, hairstyle, " +
        "clothing and identity across all scenes. " +
        "Keep scene-to-scene visual continuity."
    };

    scene.visualPrompt = createVisualPrompt({
      sceneNumber,
      storySegment,
      characters: charactersInScene,
      style,
      language,
      sceneAction,
      cameraAngle: scene.cameraAngle,
      shotType: scene.shotType,
      lighting: scene.lighting,
      environment: scene.environment,
      facialExpression: scene.facialExpression
    });

    scenes.push(scene);
  }

  return {
    project: PROJECT_NAME,

    version: "5.2",

    title: "Cinema AI Scene Plan",

    durationMinutes: duration,

    totalDurationSeconds: duration * 60,

    sceneDurationSeconds: SCENE_DURATION,

    totalScenes,

    style,

    language,

    mode,

    story: cleanStory,

    characters: characterProfiles,

    characterCount: characterProfiles.length,

    scenes,

    summary: {
      totalScenes,
      durationMinutes: duration,
      characterCount: characterProfiles.length,
      visualStyle: style,
      dialogueLanguage: language,
      planningMode: mode
    },

    generationType: "Rule-Based Scene Planning",

    externalApiUsed: false,

    creditsUsed: 0
  };
}


// --------------------------------------------
// EXPORT
// --------------------------------------------

module.exports = {
  createScenePlan
};
