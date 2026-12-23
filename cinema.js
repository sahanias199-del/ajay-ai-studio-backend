
// ============================================
// AJAY AI STUDIO - CINEMA AI 5.0
// Advanced Rule-Based Movie Scene Planner
// Story First + Character First
// Multiple Character Identity System
// Hindi + English + Bhojpuri
// 3D Cartoon + Realistic Cinematic
// No External API Calls
// ============================================

function createScenePlan(
  story,
  durationMinutes = 1,
  characters = [],
  options = {}
) {

  // 1. VALIDATION

  if (typeof story !== "string" || !story.trim()) {
    throw new Error("Please enter a story.");
  }

  if (story.length > 20000) {
    throw new Error("Story is too long. Maximum 20000 characters.");
  }

  durationMinutes = Number(durationMinutes);

  if (![1, 2, 5].includes(durationMinutes)) {
    throw new Error("Duration must be 1, 2, or 5 minutes.");
  }

  if (!Array.isArray(characters)) {
    throw new Error("Characters must be an array.");
  }

  if (characters.length > 30) {
    throw new Error("Maximum 30 characters are allowed.");
  }

  if (!options || typeof options !== "object" || Array.isArray(options)) {
    throw new Error("Invalid movie settings.");
  }

  const cleanStory = story.trim();

  // 2. MOVIE SETTINGS

  const languageMap = {
    hindi: "Hindi",
    english: "English",
    bhojpuri: "Bhojpuri"
  };

  const languageKey = String(options.language || "hindi")
    .trim()
    .toLowerCase();

  const dialogueLanguage =
    languageMap[languageKey] || "Hindi";

  const styleKey = String(options.style || "3d")
    .trim()
    .toLowerCase();

  const movieStyle =
    ["realistic", "realistic-cinematic"].includes(styleKey)
      ? "realistic"
      : "3d";

  const modeKey = String(options.mode || "story")
    .trim()
    .toLowerCase();

  const generationMode =
    ["character", "character-first"].includes(modeKey)
      ? "character"
      : "story";

  const styleDescription = movieStyle === "realistic"
    ? "Photorealistic cinematic movie style, natural human appearance, realistic skin textures, detailed environments, professional film lighting and believable body movement."
    : "High-quality cinematic 3D animated family film style, expressive characters, detailed faces, realistic fabric textures and smooth animation.";

  const sceneCount = durationMinutes * 10;
  const totalDurationSeconds = durationMinutes * 60;
  const sceneDuration = 6;

  // 3. STORY PROCESSING

  const sentences = cleanStory
    .replace(/\s+/g, " ")
    .match(/[^.!?।]+[.!?।]?/g)
    ?.map(s => s.trim())
    .filter(Boolean) || [cleanStory];

  function distributeStory(text, sentenceList, count) {

    if (sentenceList.length >= count) {

      return Array.from({ length: count }, (_, index) => {

        const start = Math.floor(
          index * sentenceList.length / count
        );

        const end = Math.floor(
          (index + 1) * sentenceList.length / count
        );

        return sentenceList.slice(start, end).join(" ");

      });

    }

    const words = text.match(/\S+/g) || [];

    return Array.from({ length: count }, (_, index) => {

      const start = Math.floor(index * words.length / count);
      const end = Math.floor((index + 1) * words.length / count);

      return words.slice(start, end).join(" ");

    });

  }

  const storySegments = distributeStory(
    cleanStory,
    sentences,
    sceneCount
  );

  // 4. CHARACTER PROFILES

  const characterList = characters.map((character, index) => {

    if (
      !character ||
      typeof character.name !== "string" ||
      !character.name.trim()
    ) {
      throw new Error(
        "Every character must have a valid name."
      );
    }

    const profile = {

      characterId: index + 1,

      name: character.name.trim(),

      age: String(character.age || "").trim(),

      gender: String(character.gender || "").trim(),

      face: String(character.face || "").trim(),

      hair: String(character.hair || "").trim(),

      clothes: String(character.clothes || "").trim(),

      personality: String(character.personality || "").trim(),

      appearanceLock: true,

      identityLock: true,

      consistencyPriority: "HIGH"

    };

    profile.visualIdentityPrompt = [

      `Character name: ${profile.name}`,
      `Age: ${profile.age || "Not specified"}`,
      `Gender: ${profile.gender || "Not specified"}`,
      `Face: ${profile.face || "Maintain established face"}`,
      `Hair: ${profile.hair || "Maintain established hairstyle"}`,
      `Clothing: ${profile.clothes || "Maintain established clothing"}`,
      `Personality: ${profile.personality || "As required by the story"}`,

      "Keep exactly the same face, hairstyle, clothing, age, body proportions and identity in every scene.",

      "Never replace this character with a different person."

    ].join(". ");

    return profile;

  });

  // 5. CHARACTER NAME MATCHING

  function findSceneCharacters(sceneText) {

    const text = sceneText.toLowerCase();

    return characterList.filter(character => {

      const name = character.name.toLowerCase();

      // Match complete English names or Hindi/Bhojpuri names.
      if (/^[a-z0-9 _-]+$/i.test(name)) {

        const escapedName = name.replace(
          /[.*+?^${}()|[\]\\]/g,
          "\\$&"
        );

        const pattern = new RegExp(
          "(^|[^a-z0-9])" +
          escapedName +
          "($|[^a-z0-9])",
          "i"
        );

        return pattern.test(text);

      }

      return text.includes(name);

    });

  }

  // 6. CHARACTER ASSIGNMENT

  function assignCharacters(sceneText, index) {

    const mentionedCharacters =
      findSceneCharacters(sceneText);

    // Character First:
    // All created characters remain part of the main movie cast.
    if (generationMode === "character") {

      return characterList;

    }

    // Story First:
    // Use only characters identified in the scene.
    if (mentionedCharacters.length > 0) {

      return mentionedCharacters;

    }

    // If a character was established in the previous scene,
    // maintain continuity when the current segment has no name.
    if (index > 0) {

      const previousCharacters =
        findSceneCharacters(storySegments[index - 1]);

      if (previousCharacters.length > 0) {
        return previousCharacters;
      }

    }

    return [];

  }

  // 7. CAMERA SETTINGS

  const cameraAngles = [
    "Wide establishing shot",
    "Medium cinematic shot",
    "Close-up facial shot",
    "Over-the-shoulder shot",
    "Low-angle cinematic shot",
    "High-angle cinematic shot",
    "Tracking shot",
    "Side profile shot",
    "Emotional close-up",
    "Wide dramatic shot"
  ];

  const cameraMovements = [
    "Slow cinematic push-in",
    "Smooth camera tracking",
    "Slow panoramic movement",
    "Gentle camera dolly",
    "Smooth character follow shot",
    "Slow cinematic zoom",
    "Steady dramatic camera movement",
    "Smooth side tracking movement",
    "Gentle camera orbit",
    "Slow cinematic pull-back"
  ];

  // 8. LIGHTING SETTINGS

  const lightingStyles = [
    "Soft natural daylight with warm highlights",
    "Golden hour cinematic lighting",
    "Soft indoor window lighting",
    "Moody dramatic lighting",
    "Warm sunset lighting",
    "Cool atmospheric lighting",
    "Soft emotional lighting",
    "Cinematic night lighting",
    "Balanced natural lighting",
    "Dramatic cinematic backlighting"
  ];

  // 9. SHOT TYPES

  const shotTypes = [
    "Establishing shot",
    "Storytelling shot",
    "Character interaction shot",
    "Emotional reaction shot",
    "Dramatic shot",
    "Environment shot",
    "Action shot",
    "Character close-up",
    "Transition shot",
    "Final cinematic shot"
  ];

  // 10. SCENE GENERATION

  const scenes = Array.from(
    { length: sceneCount },
    (_, index) => {

      const sceneNumber = index + 1;

      const sceneStory = storySegments[index] || "";

      const sceneCharacters =
        assignCharacters(sceneStory, index);

      const cameraAngle =
        cameraAngles[index % cameraAngles.length];

      const cameraMovement =
        cameraMovements[index % cameraMovements.length];

      const lighting =
        lightingStyles[index % lightingStyles.length];

      const shotType =
        shotTypes[index % shotTypes.length];

      // DIALOGUE

      const dialogueMatches = sceneStory.match(
        /["“](.+?)["”]/g
      ) || [];

      const dialogue = dialogueMatches.join(" ");

      // CHARACTER IDENTITY

      const characterDescription = sceneCharacters.length

        ? sceneCharacters
            .map(c => c.visualIdentityPrompt)
            .join(" | ")

        : "No registered main character is assigned to this scene. Do not invent or change established main characters.";

      // SCENE ACTION

      const sceneAction = sceneStory

        ? `Show this exact story moment naturally: ${sceneStory}`

        : "Create a smooth visual transition that maintains the overall movie story.";

      const facialExpression =
        "Natural facial expressions, realistic eye movement, emotional reactions and believable gestures.";

      const environment =
        "Create a detailed environment supporting the story and maintaining continuity with surrounding scenes.";

      // VISUAL PROMPT

      const visualPrompt = [

        "Create a professional cinematic movie scene.",

        `Scene number: ${sceneNumber}.`,

        `Movie style: ${styleDescription}.`,

        `Story moment: ${sceneStory || "A natural visual transition based on the movie story."}.`,

        `Characters: ${characterDescription}.`,

        `Character action: ${sceneAction}.`,

        `Facial expressions: ${facialExpression}.`,

        `Environment: ${environment}.`,

        `Camera angle: ${cameraAngle}.`,

        `Camera movement: ${cameraMovement}.`,

        `Lighting: ${lighting}.`,

        `Shot type: ${shotType}.`,

        "Maintain the exact registered character face, hairstyle, clothing, age and body proportions.",

        "Never randomly change a character's identity.",

        "Maintain visual continuity between scenes.",

        "Use natural body movements and believable interactions.",

        "No unwanted text, logos or watermarks."

      ].join(" ");

      // SCENE OUTPUT

      return {

        sceneNumber,

        durationSeconds: sceneDuration,

        startTimeSeconds: index * sceneDuration,

        endTimeSeconds: (index + 1) * sceneDuration,

        shotType,

        storySegment: sceneStory,

        description:
          `Scene ${sceneNumber}: ${sceneStory || "Visual transition"}`,

        dialogueLanguage,

        dialogue,

        narrationText: sceneStory,

        charactersInScene:
          sceneCharacters.map(c => c.name),

        characterIdsInScene:
          sceneCharacters.map(c => c.characterId),

        characterAppearance: characterDescription,

        cameraAngle,

        cameraDirection: cameraMovement,

        lighting,

        environment,

        facialExpression,

        sceneAction,

        visualStyle: styleDescription,

        visualPrompt,

        maintainCharacterConsistency: true,

        maintainVisualContinuity: true

      };

    }
  );

  // 11. FINAL MOVIE PLAN

  return {

    project: "AJAY AI STUDIO CINEMA AI",

    version: "5.0",

    generationMode: "rule-based",

    cinemaMode: generationMode,

    aiProviderConnected: false,

    promptLanguage: "English",

    dialogueLanguage,

    movieStyle: movieStyle === "3d"
      ? "Cinematic 3D Cartoon Animation"
      : "Realistic Cinematic",

    durationMinutes,

    totalDurationSeconds,

    totalScenes: sceneCount,

    story: cleanStory,

    settings: {

      cinemaMode: generationMode,

      dialogueLanguage,

      movieStyle,

      characterConsistency: true,

      visualContinuity: true

    },

    characterConsistency: {

      enabled: true,

      keepSameFace: true,

      keepSameClothes: true,

      keepSameHair: true,

      keepSameAppearance: true,

      keepSameCharacterIdentity: true,

      keepSameBodyProportions: true

    },

    characters: characterList,

    scenes

  };

}

// ============================================
// EXPORT MODULE
// ============================================

module.exports = {
  createScenePlan
};
