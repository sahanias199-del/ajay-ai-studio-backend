
// AJAY AI STUDIO - CINEMA AI
// Version 3.0 - 3D Cartoon Movie Scene Planner
// English Visual Prompts + Hindi Dialogue
// Character Consistency + Camera + Lighting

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

    const profile = {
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

    profile.visualIdentityPrompt = [
      `Character name: ${profile.name}`,
      `Age: ${profile.age}`,
      `Gender: ${profile.gender}`,
      `Face: ${profile.face}`,
      `Hair: ${profile.hair}`,
      `Clothing: ${profile.clothes}`,
      `Personality: ${profile.personality}`,
      "Keep exactly the same face, hairstyle, clothing, body proportions and identity in every scene."
    ].join(". ");

    return profile;
  });

  // 4. CHARACTER CONSISTENCY

  const characterDescription = characterList.length
    ? characterList.map(character =>
        character.visualIdentityPrompt
      ).join(" | ")
    : "Create clearly recognizable characters and maintain the same appearance throughout the entire movie.";

  // 5. MOVIE SETTINGS

  const sceneCount = durationMinutes * 10;
  const totalDurationSeconds = durationMinutes * 60;
  const sceneDuration = totalDurationSeconds / sceneCount;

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

  // 6. GENERATE SCENES

  const scenes = Array.from(
    { length: sceneCount },
    (_, index) => {

      const storyIndex = Math.min(
        sentences.length - 1,
        Math.floor(index * sentences.length / sceneCount)
      );

      const sceneStory = sentences[storyIndex];

      const cameraAngle = cameraAngles[index % cameraAngles.length];
      const cameraMovement = cameraMovements[index % cameraMovements.length];
      const lighting = lightingStyles[index % lightingStyles.length];
      const shotType = shotTypes[index % shotTypes.length];

      // Extract dialogue written inside quotation marks.

      const dialogueMatches = sceneStory.match(
        /["“](.+?)["”]/g
      ) || [];

      const dialogue = dialogueMatches.length
        ? dialogueMatches.join(" ")
        : "";

      // 7. SCENE ACTION AND EMOTION

      const sceneAction =
        `Show the characters naturally acting out this story moment: ${sceneStory}`;

      const facialExpression =
        "Use expressive facial animation appropriate to the story moment, with natural eye movement and realistic emotional reactions.";

      const environment =
        "Create a detailed cinematic environment that visually supports the story moment and remains consistent with surrounding scenes.";

      const visualStyle =
        "High-quality 3D animated family film style, detailed characters, expressive faces, realistic fabric textures, cinematic composition and smooth animation.";

      // 8. ENGLISH VIDEO GENERATION PROMPT

      const visualPrompt = [
        "Create a high-quality cinematic 3D animated movie scene.",
        `Scene number: ${index + 1}.`,
        `Shot type: ${shotType}.`,
        `Story moment (original text): ${sceneStory}.`,
        `Character appearance: ${characterDescription}.`,
        `Character action: ${sceneAction}.`,
        `Facial expressions: ${facialExpression}.`,
        `Environment and background: ${environment}.`,
        `Camera angle: ${cameraAngle}.`,
        `Camera movement: ${cameraMovement}.`,
        `Lighting: ${lighting}.`,
        `Visual style: ${visualStyle}.`,
        "Maintain exact character identity, face, hairstyle, clothes and body proportions across all scenes.",
        "Use natural body movement, believable gestures and smooth animation.",
        "Maintain visual continuity with the previous and next scenes.",
        "Do not randomly change character designs or clothing.",
        "No unwanted text, logos or watermarks."
      ].join(" ");

      // 9. SCENE OUTPUT

      return {

        sceneNumber: index + 1,

        durationSeconds: sceneDuration,

        startTimeSeconds: index * sceneDuration,

        endTimeSeconds: (index + 1) * sceneDuration,

        shotType: shotType,

        storySegment: sceneStory,

        description: `Scene ${index + 1}: ${sceneStory}`,

        dialogueLanguage: "Hindi",

        dialogue: dialogue,

        narrationText: sceneStory,

        charactersInScene: characterList.map(
          character => character.name
        ),

        characterAppearance: characterDescription,

        cameraAngle: cameraAngle,

        cameraDirection: cameraMovement,

        lighting: lighting,

        environment: environment,

        facialExpression: facialExpression,

        sceneAction: sceneAction,

        visualStyle: visualStyle,

        visualPrompt: visualPrompt,

        maintainCharacterConsistency: true,

        maintainVisualContinuity: true

      };
    }
  );

  // 10. FINAL CINEMA PLAN

  return {

    project: "AJAY AI STUDIO CINEMA AI",

    version: "3.0",

    generationMode: "rule-based",

    aiProviderConnected: false,

    promptLanguage: "English",

    dialogueLanguage: "Hindi",

    movieStyle: "Cinematic 3D Cartoon Animation",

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

      keepSameCharacterIdentity: true,

      keepSameBodyProportions: true

    },

    characters: characterList,

    scenes: scenes

  };
}

// EXPORT MODULE

module.exports = {
  createScenePlan
};
