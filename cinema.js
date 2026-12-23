
// AJAY AI STUDIO - CINEMA AI
// Version 4.0
// Advanced Rule-Based Movie Scene Planner
// Character Identity + Scene Assignment
// Hindi + English + Bhojpuri
// 3D Cartoon + Realistic Cinematic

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

  durationMinutes = Number(durationMinutes);

  if (![1, 2, 5].includes(durationMinutes)) {
    throw new Error("Duration must be 1, 2, or 5 minutes.");
  }

  if (!Array.isArray(characters)) {
    throw new Error("Characters must be an array.");
  }

  if (!options || typeof options !== "object" || Array.isArray(options)) {
    throw new Error("Invalid movie settings.");
  }

  const cleanStory = story.trim();

  // 2. MOVIE SETTINGS

  const allowedLanguages = ["Hindi", "English", "Bhojpuri"];

  const dialogueLanguage = allowedLanguages.includes(options.language)
    ? options.language
    : "Hindi";

  const allowedStyles = ["3d", "realistic"];

  const movieStyle = allowedStyles.includes(options.style)
    ? options.style
    : "3d";

  const styleDescription = movieStyle === "realistic"
    ? "Photorealistic cinematic movie style, natural human appearance, realistic skin textures, believable environments, professional film lighting and realistic body movement."
    : "High-quality cinematic 3D animated family film style, detailed characters, expressive faces, realistic fabric textures and smooth animation.";

  const sceneCount = durationMinutes * 10;
  const totalDurationSeconds = durationMinutes * 60;
  const sceneDuration = 6;

  // 3. STORY PROCESSING

  const sentences = cleanStory
    .replace(/\s+/g, " ")
    .match(/[^.!?।]+[.!?।]?/g)
    ?.map(s => s.trim())
    .filter(Boolean) || [cleanStory];

  // Divide story without unnecessarily repeating sentences.

  function distributeStory(text, sentenceList, count) {

    if (sentenceList.length >= count) {

      return Array.from({ length: count }, (_, index) => {

        const start = Math.floor(index * sentenceList.length / count);
        const end = Math.floor((index + 1) * sentenceList.length / count);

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
      throw new Error("Every character must have a valid name.");
    }

    const profile = {

      characterId: index + 1,

      name: character.name.trim(),

      age: String(character.age || ""),

      gender: String(character.gender || ""),

      face: String(character.face || ""),

      hair: String(character.hair || ""),

      clothes: String(character.clothes || ""),

      personality: String(character.personality || ""),

      appearanceLock: true,

      identityLock: true

    };

    profile.visualIdentityPrompt = [

      `Character name: ${profile.name}`,
      `Age: ${profile.age}`,
      `Gender: ${profile.gender}`,
      `Face: ${profile.face}`,
      `Hair: ${profile.hair}`,
      `Clothing: ${profile.clothes}`,
      `Personality: ${profile.personality}`,

      "Maintain exactly the same face, hairstyle, clothing, body proportions, age and identity in every scene."

    ].join(". ");

    return profile;

  });

  // 5. CHARACTER ASSIGNMENT

  function findSceneCharacters(sceneText) {

    const text = sceneText.toLowerCase();

    return characterList.filter(character => {

      const name = character.name.toLowerCase();

      return text.includes(name);

    });

  }

  // 6. CAMERA SETTINGS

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

  // 7. LIGHTING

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

  // 8. SHOT TYPES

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

  // 9. GENERATE SCENES

  const scenes = Array.from(
    { length: sceneCount },
    (_, index) => {

      const sceneNumber = index + 1;

      const sceneStory = storySegments[index];

      const sceneCharacters = findSceneCharacters(sceneStory);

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
        ? sceneCharacters.map(c => c.visualIdentityPrompt).join(" | ")
        : "Use the established movie character designs only when they are required by the story. Do not introduce random characters.";

      // SCENE ACTION

      const sceneAction = sceneStory
        ? `Show the story moment naturally: ${sceneStory}`
        : "Create a natural visual transition that continues the movie story without introducing unrelated events.";

      const facialExpression =
        "Natural facial expressions, realistic eye movement, emotional reactions and believable gestures.";

      const environment =
        "Create a detailed environment that supports the story and maintains continuity with surrounding scenes.";

      // VISUAL PROMPT

      const visualPrompt = [

        "Create a professional cinematic movie scene.",

        `Scene number: ${sceneNumber}.`,

        `Movie style: ${styleDescription}.`,

        `Story moment: ${sceneStory || "Visual transition based on the overall movie story."}.`,

        `Characters: ${characterDescription}.`,

        `Character action: ${sceneAction}.`,

        `Facial expressions: ${facialExpression}.`,

        `Environment: ${environment}.`,

        `Camera angle: ${cameraAngle}.`,

        `Camera movement: ${cameraMovement}.`,

        `Lighting: ${lighting}.`,

        `Shot type: ${shotType}.`,

        "Maintain exact character face, hairstyle, clothing, age, body proportions and identity.",

        "Maintain visual continuity between scenes.",

        "Use natural body movements and believable interactions.",

        "Do not randomly change character designs.",

        "No unwanted text, logos or watermarks."

      ].join(" ");

      // SCENE OUTPUT

      return {

        sceneNumber: sceneNumber,

        durationSeconds: sceneDuration,

        startTimeSeconds: index * sceneDuration,

        endTimeSeconds: (index + 1) * sceneDuration,

        shotType: shotType,

        storySegment: sceneStory,

        description: `Scene ${sceneNumber}: ${sceneStory}`,

        dialogueLanguage: dialogueLanguage,

        dialogue: dialogue,

        narrationText: sceneStory,

        charactersInScene: sceneCharacters.map(c => c.name),

        characterIdsInScene: sceneCharacters.map(c => c.characterId),

        characterAppearance: characterDescription,

        cameraAngle: cameraAngle,

        cameraDirection: cameraMovement,

        lighting: lighting,

        environment: environment,

        facialExpression: facialExpression,

        sceneAction: sceneAction,

        visualStyle: styleDescription,

        visualPrompt: visualPrompt,

        maintainCharacterConsistency: true,

        maintainVisualContinuity: true

      };

    }
  );

  // 10. FINAL MOVIE PLAN

  return {

    project: "AJAY AI STUDIO CINEMA AI",

    version: "4.0",

    generationMode: "rule-based",

    aiProviderConnected: false,

    promptLanguage: "English",

    dialogueLanguage: dialogueLanguage,

    movieStyle: movieStyle === "3d"
      ? "Cinematic 3D Cartoon Animation"
      : "Realistic Cinematic",

    durationMinutes: durationMinutes,

    totalDurationSeconds: totalDurationSeconds,

    totalScenes: sceneCount,

    story: cleanStory,

    settings: {

      dialogueLanguage: dialogueLanguage,

      movieStyle: movieStyle,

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

    scenes: scenes

  };

}

// EXPORT MODULE

module.exports = {
  createScenePlan
};
