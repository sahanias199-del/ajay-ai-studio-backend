
// AJAY AI STUDIO - CINEMA AI
// Story Scene Planner + Character Consistency

function createScenePlan(story, durationMinutes = 1, characters = []) {
  if (!story || typeof story !== "string") {
    throw new Error("Please enter a story.");
  }

  if (![1, 2, 5].includes(durationMinutes)) {
    throw new Error("Duration must be 1, 2, or 5 minutes.");
  }

  if (!Array.isArray(characters)) {
    throw new Error("Characters must be an array.");
  }

  const sceneCount = durationMinutes * 10;

  const characterList = characters.map((character, index) => {
    if (!character || typeof character.name !== "string" || !character.name.trim()) {
      throw new Error("Every character must have a name.");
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

  return {
    project: "AJAY AI STUDIO CINEMA AI",
    durationMinutes,
    totalScenes: sceneCount,
    story: story.trim(),

    characterConsistency: {
      enabled: true,
      keepSameFace: true,
      keepSameClothes: true,
      keepSameAppearance: true
    },

    characters: characterList,

    scenes: Array.from({ length: sceneCount }, (_, index) => ({
      sceneNumber: index + 1,
      durationSeconds: 6,
      description: "",
      dialogue: "",
      charactersInScene: [],
      visualStyle: "cinematic",
      maintainCharacterConsistency: true
    }))
  };
}

module.exports = {
  createScenePlan
};

