// AJAY AI STUDIO - CINEMA AI 3.0
// Free Rule-Based Movie Scene Planner
// No External API - No Credits Required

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
    throw new Error("Story must be under 20,000 characters.");
  }

  durationMinutes = Number(durationMinutes);

  if (![1, 2, 5].includes(durationMinutes)) {
    throw new Error("Duration must be 1, 2, or 5 minutes.");
  }

  if (!Array.isArray(characters)) {
    throw new Error("Characters must be an array.");
  }

  if (characters.length > 20) {
    throw new Error("Maximum 20 characters allowed.");
  }

  options = options && typeof options === "object"
    ? options
    : {};

  const mode = options.mode === "character-first"
    ? "character-first"
    : "story-first";

  const visualStyle = [
    "3d-cartoon",
    "realistic-cinematic"
  ].includes(options.visualStyle)
    ? options.visualStyle
    : "realistic-cinematic";

  const language = [
    "Hindi",
    "English",
    "Bhojpuri"
  ].includes(options.language)
    ? options.language
    : "Hindi";

  // 2. CHARACTER INFORMATION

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

    const name = character.name.trim();

    if (name.length > 60) {
      throw new Error("Character name is too long.");
    }

    return {
      characterId: index + 1,
      name,
      age: String(character.age || ""),
      gender: String(character.gender || ""),
      face: String(character.face || ""),
      hair: String(character.hair || ""),
      clothes: String(character.clothes || ""),
      personality: String(character.personality || ""),

      appearanceLock: true,
      faceLock: true,
      hairLock: true,
      clothesLock: true,

      consistencyInstruction:
        "Keep exactly the same face, hairstyle, age and clothes in every scene."
    };
  });

  // 3. STORY DIVISION

  const sceneCount = durationMinutes * 10;
  const words = story.trim().split(/\s+/);
  const scenes = [];

  function findCharactersInScene(segment) {
    const lowerSegment = segment.toLowerCase();

    const found = characterList.filter(character =>
      lowerSegment.includes(character.name.toLowerCase())
    );

    // If no name appears in a scene, use the full cast
    // so that the planner does not lose character references.

    return found.length ? found : characterList;
  }

  // 4. SCENE GENERATION

  for (let i = 0; i < sceneCount; i++) {
    const start = Math.floor(
      i * words.length / sceneCount
    );

    const end = Math.floor(
      (i + 1) * words.length / sceneCount
    );

    const storyPart = words.slice(start, end).join(" ");
    const sceneNumber = i + 1;

    let description;

    if (sceneNumber === 1) {
      description =
        "Opening scene. Establish the location, atmosphere and main story.";
    } else if (sceneNumber === sceneCount) {
      description =
        "Final scene. Bring the story to a meaningful conclusion.";
    } else {
      description =
        `Story development scene ${sceneNumber}.`;
    }

    description += " " + (
      storyPart || "Continue the visual storytelling naturally."
    );

    const sceneCharacters =
      findCharactersInScene(storyPart);

    const characterPrompts = sceneCharacters.map(character => {
      return [
        `Character: ${character.name}`,
        `Age: ${character.age}`,
        `Gender: ${character.gender}`,
        `Face: ${character.face}`,
        `Hair: ${character.hair}`,
        `Clothes: ${character.clothes}`,
        `Personality: ${character.personality}`,
        "Maintain exactly the same character appearance."
      ].join(", ");
    });

    // 5. VISUAL STYLE

    const stylePrompt =
      visualStyle === "3d-cartoon"
        ? "High quality 3D animated cartoon movie, expressive characters, detailed 3D environment, smooth cinematic animation."
        : "Realistic cinematic movie, natural human expressions, realistic environment, professional film cinematography.";

    // 6. IMAGE PROMPT

    const imagePrompt = [
      stylePrompt,
      description,
      ...characterPrompts,
      "Maintain character face, hairstyle and clothing consistency.",
      "Professional lighting, detailed background, cinematic composition.",
      "No text, no watermark."
    ].join(" ");

    // 7. VIDEO PROMPT

    const videoPrompt = [
      "Create a cinematic 6-second video scene.",
      description,
      ...characterPrompts,
      "Use natural body movements and facial expressions.",
      "Keep character identity and clothing consistent.",
      "Use smooth camera movement and cinematic lighting.",
      "No sudden character appearance changes."
    ].join(" ");

    // 8. DIALOGUE / NARRATION

    let dialogueLabel = "Narrator";

    if (language === "English") {
      dialogueLabel = "Narrator";
    } else if (language === "Bhojpuri") {
      dialogueLabel = "सूत्रधार";
    } else {
      dialogueLabel = "कथावाचक";
    }

    const dialogue = storyPart
      ? `${dialogueLabel}: ${storyPart}`
      : `${dialogueLabel}: कहानी आगे बढ़ती है।`;

    // 9. SAVE SCENE

    scenes.push({
      sceneNumber,
      durationSeconds: 6,

      storySegment: storyPart,
      description,

      dialogue,
      dialogueLanguage: language,

      charactersInScene: sceneCharacters.map(
        character => character.name
      ),

      characterDetails: sceneCharacters,

      imagePrompt,
      videoPrompt,

      visualStyle,
      maintainCharacterConsistency: true
    });
  }

  // 10. FINAL PROJECT PLAN

  return {
    project: "AJAY AI STUDIO CINEMA AI",

    version: "3.0",

    generationMode: "Free Rule Based Scene Planner",

    mode,
    language,
    visualStyle,

    durationMinutes,
    totalScenes: sceneCount,
    totalDurationSeconds: durationMinutes * 60,

    story: story.trim(),

    characterConsistency: {
      enabled: true,
      keepSameFace: true,
      keepSameHair: true,
      keepSameClothes: true,
      keepSameAppearance: true,
      characterReferenceRequired: true
    },

    characters: characterList,

    scenes
  };
}

// EXPORT

module.exports = {
  createScenePlan
};
