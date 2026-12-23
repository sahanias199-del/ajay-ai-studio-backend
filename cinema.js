
// AJAY AI STUDIO - CINEMA AI
// Free Automatic Story Planner
// No External API - No Credits Required

function createScenePlan(story, durationMinutes = 1, characters = []) {

  // 1. VALIDATION

  if (!story || typeof story !== "string" || !story.trim()) {
    throw new Error("Please enter a story.");
  }

  if (![1, 2, 5].includes(durationMinutes)) {
    throw new Error("Duration must be 1, 2, or 5 minutes.");
  }

  if (!Array.isArray(characters)) {
    throw new Error("Characters must be an array.");
  }

  if (characters.length > 20) {
    throw new Error("Maximum 20 characters are allowed.");
  }

  const sceneCount = durationMinutes * 10;

  // 2. CHARACTER INFORMATION

  const characterList = characters.map((character, index) => {

    if (
      !character ||
      typeof character.name !== "string" ||
      !character.name.trim()
    ) {
      throw new Error("Every character must have a name.");
    }

    return {
      characterId: index + 1,
      name: character.name.trim(),
      age: String(character.age || ""),
      gender: String(character.gender || ""),
      face: String(character.face || ""),
      hair: String(character.hair || ""),
      clothes: String(character.clothes || ""),
      personality: String(character.personality || ""),

      appearanceLock: true,
      faceLock: true,
      clothesLock: true,
      hairLock: true
    };
  });

  // 3. DIVIDE STORY INTO SCENES

  const words = story.trim().split(/\s+/);

  const scenes = [];

  for (let i = 0; i < sceneCount; i++) {

    const start = Math.floor(i * words.length / sceneCount);
    const end = Math.floor((i + 1) * words.length / sceneCount);

    const storyPart = words.slice(start, end).join(" ");

    const sceneNumber = i + 1;

    // 4. CHARACTER APPEARANCE PROMPT

    const characterPrompts = characterList.map(character => {

      return [
        `Character: ${character.name}`,
        `Age: ${character.age}`,
        `Gender: ${character.gender}`,
        `Face: ${character.face}`,
        `Hair: ${character.hair}`,
        `Clothes: ${character.clothes}`,
        `Personality: ${character.personality}`,
        "Maintain exactly the same face, hairstyle and clothes."
      ].join(", ");

    });

    // 5. AUTOMATIC SCENE DESCRIPTION

    let description;

    if (sceneNumber === 1) {
      description = "Opening scene. Introduce the story and its setting. ";
    } else if (sceneNumber === sceneCount) {
      description = "Final scene. Bring the story to its conclusion. ";
    } else {
      description = `Story development scene ${sceneNumber}. `;
    }

    description += storyPart || "Continue the visual storytelling.";

    // 6. IMAGE GENERATION PROMPT

    const imagePrompt = [
      "Create a high quality cinematic movie scene.",
      description,
      ...characterPrompts,
      "Keep character appearance consistent across all scenes.",
      "Professional cinematic lighting, detailed environment,",
      "natural expressions, realistic camera composition,",
      "high quality movie cinematography, no text, no watermark."
    ].join(" ");

    // 7. DIALOGUE / NARRATION

    const dialogue = storyPart
      ? `Narrator: ${storyPart}`
      : "Continue the story naturally.";

    // 8. SAVE SCENE

    scenes.push({

      sceneNumber: sceneNumber,

      durationSeconds: 6,

      storySegment: storyPart,

      description: description,

      dialogue: dialogue,

      charactersInScene: characterList.map(
        character => character.name
      ),

      characterDetails: characterList,

      imagePrompt: imagePrompt,

      visualStyle: "cinematic",

      maintainCharacterConsistency: true

    });
  }

  // 9. FINAL PROJECT PLAN

  return {

    project: "AJAY AI STUDIO CINEMA AI",

    version: "2.0",

    generationMode: "Free Rule Based Scene Planner",

    durationMinutes: durationMinutes,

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

    scenes: scenes

  };
}

// EXPORT FUNCTION

module.exports = {
  createScenePlan
};
