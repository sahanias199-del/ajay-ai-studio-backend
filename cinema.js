
// AJAY AI STUDIO - CINEMA AI
// Story Scene Planner + Character Consistency
// Version 2.0 - Rule Based Scene Generator

function createScenePlan(story, durationMinutes = 1, characters = []) {

  // 1. VALIDATION

  if (typeof story !== "string" || !story.trim()) {
    throw new Error("Please enter a story.");
  }

  durationMinutes = Number(durationMinutes);

  if (![1, 2, 5].includes(durationMinutes)) {
    throw new Error("Duration must be 1, 2, or 5 minutes.");
  }

  if (!Array.isArray(characters)) {
    throw new Error("Characters must be an array.");
  }

  // 2. STORY PROCESSING

  const cleanStory = story.trim();

  const sentences = cleanStory
    .replace(/\s+/g, " ")
    .match(/[^.!?।]+[.!?।]?/g)
    ?.map(sentence => sentence.trim())
    .filter(Boolean) || [cleanStory];

  // 3. CHARACTER PROFILES

  const characterList = characters.map((character, index) => {

    if (
      !character ||
      typeof character.name !== "string" ||
      !character.name.trim()
    ) {
      throw new Error("Every character must have a valid name.");
    }

    return {
      characterId: index + 1,
      name: character.name.trim(),
      age: character.age || "",
      gender: character.gender || "",
      face: character.face || "",
      hair: character.hair || "",
      clothes: character.clothes || "",
      personality: character.personality || "",
      appearanceLock: true
    };
  });

  // 4. CHARACTER CONSISTENCY PROMPT

  const characterDescription = characterList.map(character => {

    return [
      `Name: ${character.name}`,
      `Age: ${character.age}`,
      `Gender: ${character.gender}`,
      `Face: ${character.face}`,
      `Hair: ${character.hair}`,
      `Clothes: ${character.clothes}`,
      `Personality: ${character.personality}`
    ].join(", ");

  }).join(" | ");

  // 5. SCENE SETTINGS

  const sceneCount = durationMinutes * 10;
  const totalDurationSeconds = durationMinutes * 60;

  const sceneDuration = totalDurationSeconds / sceneCount;

  // 6. GENERATE STORY SCENES

  const scenes = Array.from(
    { length: sceneCount },
    (_, index) => {

      const start = Math.floor(
        index * sentences.length / sceneCount
      );

      const end = Math.floor(
        (index + 1) * sentences.length / sceneCount
      );

      const sceneSentences = sentences.slice(start, end);

      const sceneStory = sceneSentences.length
        ? sceneSentences.join(" ")
        : "A cinematic transition connecting the previous scene to the next scene.";

      // Extract existing dialogue from quotation marks.
      const dialogueMatches = sceneStory.match(
        /["“](.+?)["”]/g
      ) || [];

      const dialogue = dialogueMatches.length
        ? dialogueMatches.join(" ")
        : sceneStory;

      // 7. VISUAL DESCRIPTION

      const description =
        `Scene ${index + 1}: ${sceneStory}`;

      // 8. VIDEO GENERATION PROMPT

      const visualPrompt = [
        "Create a cinematic 3D animated movie scene.",
        `Scene description: ${sceneStory}`,
        characterDescription
          ? `Character appearance: ${characterDescription}`
          : "Use consistent character appearances throughout the movie.",
        "Maintain consistent faces, hairstyles, clothing and body proportions.",
        "Use expressive facial emotions and natural body movements.",
        "Use cinematic lighting, detailed backgrounds and smooth camera movement.",
        "Maintain visual continuity with previous and next scenes.",
        "High quality 3D animation, cinematic composition."
      ].join(" ");

      return {

        sceneNumber: index + 1,

        durationSeconds: sceneDuration,

        startTimeSeconds: index * sceneDuration,

        endTimeSeconds: (index + 1) * sceneDuration,

        storySegment: sceneStory,

        description: description,

        dialogue: dialogue,

        charactersInScene: characterList.map(
          character => character.name
        ),

        visualStyle: "cinematic 3D animation",

        cameraDirection:
          "Use smooth cinematic camera movement.",

        emotions:
          "Express emotions according to the story.",

        visualPrompt: visualPrompt,

        maintainCharacterConsistency: true

      };
    }
  );

  // 9. FINAL CINEMA PLAN

  return {

    project: "AJAY AI STUDIO CINEMA AI",

    version: "2.0",

    generationMode: "rule-based",

    aiProviderConnected: false,

    durationMinutes: durationMinutes,

    totalDurationSeconds: totalDurationSeconds,

    totalScenes: sceneCount,

    story: cleanStory,

    characterConsistency: {

      enabled: true,

      keepSameFace: true,

      keepSameClothes: true,

      keepSameHair: true,

      keepSameAppearance: true,

      keepSameCharacterIdentity: true

    },

    characters: characterList,

    scenes: scenes

  };
}

// EXPORT MODULE

module.exports = {
  createScenePlan
};
