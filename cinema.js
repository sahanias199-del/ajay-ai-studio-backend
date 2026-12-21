// AJAY AI STUDIO - CINEMA AI
// Story Scene Planner - Development Version

function createScenePlan(story, durationMinutes = 1) {
  if (!story || typeof story !== "string") {
    throw new Error("Please enter a story.");
  }

  if (![1, 2, 5].includes(durationMinutes)) {
    throw new Error("Duration must be 1, 2, or 5 minutes.");
  }

  const sceneCount = durationMinutes * 10;

  return {
    project: "AJAY AI STUDIO CINEMA AI",
    durationMinutes,
    totalScenes: sceneCount,
    story: story.trim(),
    scenes: Array.from({ length: sceneCount }, (_, index) => ({
      sceneNumber: index + 1,
      durationSeconds: 6,
      description: "",
      dialogue: "",
      visualStyle: "cinematic"
    }))
  };
}

module.exports = {
  createScenePlan
};
