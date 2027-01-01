"use strict";

// ============================================
// AJAY AI STUDIO - CINEMA AI 5.7
// Smart Rule-Based Scene Expansion
// No External API - Zero Magic Hour Credits
// ============================================

const PROJECT_NAME = "AJAY AI STUDIO - CINEMA AI";
const VERSION = "5.7";

const ALLOWED_DURATIONS = [1, 2, 5];
const SCENE_DURATION_SECONDS = 6;
const MAX_STORY_LENGTH = 20000;
const MAX_CHARACTERS = 30;

// ============================================
// BASIC HELPERS
// ============================================

function cleanText(value, fallback = "") {
  if (value === null || value === undefined) return fallback;

  return String(value)
    .replace(/\s+/g, " ")
    .trim() || fallback;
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

function safeArray(value) {
  return Array.isArray(value) ? value : [];
}

// ============================================
// SENTENCE SPLITTER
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

  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    current += ch;

    if (activeQuote) {
      if (ch === activeQuote) activeQuote = null;
      continue;
    }

    if (quotePairs[ch]) {
      // A straight apostrophe inside a word (Mother's) is not
      // the start of quoted dialogue.
      if (ch === "'" && i > 0 && /[\p{L}\p{N}]/u.test(source[i - 1])) {
        continue;
      }
      activeQuote = quotePairs[ch];
      continue;
    }

    if (/[.!?।]/u.test(ch)) {
      if (current.trim()) sentences.push(current.trim());
      current = "";
    }
  }

  if (current.trim()) sentences.push(current.trim());

  return sentences;
}

// ============================================
// STORY MOMENT EXTRACTION
// ============================================

function splitStoryClauses(sentence) {
  const source = String(sentence || "");
  const parts = [];
  const quotePairs = {
    "“": "”", "‘": "’", '"': '"', "'": "'",
    "「": "」", "『": "』", "«": "»"
  };
  let activeQuote = null;
  let current = "";

  // Split punctuation only outside quoted dialogue. Commas inside
  // dialogue must remain part of the original spoken sentence.
  for (const ch of source) {
    if (activeQuote) {
      current += ch;
      if (ch === activeQuote) activeQuote = null;
      continue;
    }
    if (quotePairs[ch]) {
      // Do not mistake possessives/contractions for quoted dialogue.
      if (ch === "'" && current.length > 0 && /[\p{L}\p{N}]/u.test(current[current.length - 1])) {
        current += ch;
        continue;
      }
      activeQuote = quotePairs[ch];
      current += ch;
      continue;
    }
    if (/[;:—–]/u.test(ch)) {
      if (current.trim()) parts.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current.trim());

  const result = [];
  for (const part of parts) {
    let subParts = part.split(
      /\s+(?=(?:फिर|लेकिन|इसके बाद|तभी|उधर|और फिर)\s+)/u
    ).map(x => x.trim()).filter(Boolean);

    const refined = [];
    for (const item of subParts) {
      // Split compact Hindi biography sentences into two faithful facts.
      // Example: "राजू 25 साल का एक गरीब लड़का है" becomes age + situation.
      const trailingPunctuation = (item.match(/[।.!?]+$/u) || [""])[0];
      const itemCore = item.slice(0, item.length - trailingPunctuation.length).trim();
      let match = itemCore.match(/^(.+?)\s+(\d+)\s+साल\s+का\s+एक\s+(.+?)\s+है$/u);
      if (match) {
        refined.push(`${match[1]} ${match[2]} साल का है`);
        refined.push(`${match[1]} एक ${match[3]} है${trailingPunctuation}`);
        continue;
      }

      // Preserve the mother's effort and the education outcome as separate beats.
      match = item.match(/^(उसकी\s+माँ|उसकी\s+मां|माँ|मां)\s+ने\s+मेहनत\s+करके\s+(.+)$/u);
      if (match) {
        refined.push(`${match[1]} ने मेहनत की`);
        refined.push(`${match[1]} ने ${match[2]}`);
        continue;
      }

      // Separate two explicitly stated actions joined by "और".
      match = item.match(/^(.+?)\s+और\s+(.+)$/u);
      if (match && /(?:चला\s+गया|चली\s+गई|गया|गई|करता|करती|किया|की)$/u.test(match[1])) {
        refined.push(match[1].trim());
        refined.push(match[2].trim());
        continue;
      }

      // Separate receiving news from the fact being reported.
      match = item.match(/^(.+?)\s+पता\s+चला\s+कि\s+(.+)$/u);
      if (match) {
        refined.push((match[1] + " पता चला").trim());
        refined.push(match[2].trim());
        continue;
      }

      refined.push(item);
    }
    result.push(...refined);
  }

  return result.length ? result : [source];
}

function createStoryMoments(story, sceneCount) {
  const sentences = splitSentences(story);
  const moments = [];

  for (const sentence of sentences) {
    const parts = splitStoryClauses(sentence);
    for (const part of parts) {
      // Keep repeated events: the same sentence can intentionally occur twice in a story.
      if (part) moments.push(part);
    }
  }

  if (!moments.length) {
    moments.push("Visualize the supplied story naturally.");
  }

  // If the story contains more distinct moments than available scenes,
  // combine adjacent moments so no part of the story is silently dropped.
  // This preserves story order and does not invent new plot events.
  if (moments.length > sceneCount) {
    const groupedMoments = [];
    for (let i = 0; i < sceneCount; i++) {
      const start = Math.floor(i * moments.length / sceneCount);
      const end = Math.floor((i + 1) * moments.length / sceneCount);
      groupedMoments.push(moments.slice(start, end).join(" "));
    }
    moments.length = 0;
    moments.push(...groupedMoments);
  }

  // Each story moment is assigned a continuous scene range.
  // Short stories receive different camera/action coverage,
  // not fabricated plot events.
  const result = [];
  const coverageNames = [
    "Establish the setting and situation",
    "Show the character in the environment",
    "Focus on a meaningful visual detail",
    "Show a natural body movement",
    "Capture the character's emotional reaction"
  ];

  for (let i = 0; i < sceneCount; i++) {
    const momentIndex = Math.min(
      moments.length - 1,
      Math.floor(i * moments.length / sceneCount)
    );

    const coverageIndex = i % coverageNames.length;

    result.push({
      text: moments[momentIndex],
      momentIndex,
      coverage: coverageNames[coverageIndex],
      coverageIndex,
      repeatedMoment: moments.length < sceneCount
    });
  }

  return result;
}

// ============================================
// CHARACTER NORMALIZATION
// ============================================

function normalizeCharacters(characters) {
  const usedIds = new Set();

  return safeArray(characters)
    .slice(0, MAX_CHARACTERS)
    .map((character, index) => {
      const item = character && typeof character === "object"
        ? character
        : {};

      const name = cleanText(item.name, "Character " + (index + 1));

      const aliases = Array.isArray(item.aliases)
        ? item.aliases.map(x => cleanText(x)).filter(Boolean)
        : cleanText(item.aliases)
            .split(/[,;|]/)
            .map(x => x.trim())
            .filter(Boolean);

      const age = cleanText(item.age, "Not specified");
      const gender = cleanText(item.gender, "Not specified");
      const relationship = cleanText(item.relationship, "");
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

      const baseId = cleanText(item.id, makeId(name, index));
      let uniqueId = baseId;
      let suffix = 2;
      while (usedIds.has(uniqueId)) {
        uniqueId = baseId + "-" + suffix;
        suffix += 1;
      }
      usedIds.add(uniqueId);

      const appearanceLock = [
        "CHARACTER IDENTITY LOCK: " + name,
        "Age: " + age,
        "Gender: " + gender,
        "Relationship: " + (relationship || "Not specified"),
        "Face: " + face,
        "Hair: " + hair,
        "Clothes: " + clothes,
        "Personality: " + personality,
        "Keep the same face, age, hairstyle, clothing design and identity in every scene."
      ].join("; ");

      return {
        id: uniqueId,
        name,
        age,
        gender,
        relationship,
        face,
        hair,
        clothes,
        personality,
        aliases,
        appearanceLock,
        consistencyInstructions:
          "Use the same character identity, face, hairstyle, clothing, age and body proportions in every scene. Never redesign or recast this character."
      };
    });
}

// ============================================
// HINDI / BHOJPURI CHARACTER ALIASES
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
  maa: ["माँ", "मां", "अम्मा"],
  mummy: ["मम्मी", "माँ", "मां"],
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
    ...safeArray(character.aliases)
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

  // Hindi and other Unicode names are matched as text.
  if (/[\u0900-\u097f]/u.test(target)) {
    return source.includes(target);
  }

  const regex = new RegExp(
    "(^|[^\\p{L}\\p{N}])" +
    escapeRegex(target) +
    "(?=$|[^\\p{L}\\p{N}])",
    "iu"
  );

  return regex.test(source);
}

function relationshipTerms(character) {
  const role = getCharacterRole(character);
  const roleMap = {
    mother: ["माँ", "मां", "माता", "अम्मा", "मम्मी", "mother", "mom", "mummy", "maa"],
    father: ["पिता", "पिताजी", "बाबूजी", "पापा", "father", "dad", "papa"],
    brother: ["भाई", "भैया", "brother"],
    sister: ["बहन", "दीदी", "sister"],
    son: ["बेटा", "पुत्र", "son"],
    daughter: ["बेटी", "पुत्री", "daughter"],
    wife: ["पत्नी", "बीवी", "wife"],
    husband: ["पति", "husband"]
  };
  return roleMap[role] || [];
}

function getCharacterRole(character) {
  const identity = [character.name, ...safeArray(character.aliases)]
    .join(" ")
    .toLowerCase();
  const relationship = String(character.relationship || "").trim().toLowerCase();
  const value = identity + " " + relationship;

  if (/mother|mom|mummy|maa|माँ|मां|माता|अम्मा|मम्मी/u.test(identity) || /^(?:mother|mom|mummy|maa|माँ|मां|माता|अम्मा|मम्मी)(?:\s|$)/u.test(relationship)) return "mother";
  if (/father|dad|papa|पिता|पिताजी|बाबूजी|पापा/u.test(identity) || /^(?:father|dad|papa|पिता|पिताजी|बाबूजी|पापा)(?:\s|$)/u.test(relationship)) return "father";
  if (/brother|भाई|भैया/u.test(identity) || /^(?:brother|भाई|भैया)(?:\s|$)/u.test(relationship)) return "brother";
  if (/sister|बहन|दीदी/u.test(identity) || /^(?:sister|बहन|दीदी)(?:\s|$)/u.test(relationship)) return "sister";
  if (/wife|पत्नी|बीवी/u.test(identity) || /^(?:wife|पत्नी|बीवी)(?:\s|$)/u.test(relationship)) return "wife";
  if (/husband|पति/u.test(identity) || /^(?:husband|पति)(?:\s|$)/u.test(relationship)) return "husband";
  if (/son|बेटा|पुत्र/u.test(identity) || /^(?:son|बेटा|पुत्र)(?:\s|$)/u.test(relationship)) return "son";
  if (/daughter|बेटी|पुत्री/u.test(identity) || /^(?:daughter|बेटी|पुत्री)(?:\s|$)/u.test(relationship)) return "daughter";
  return "";
}

function inferCharacterRelationships(story, characters) {
  const source = String(story || "");
  const firstNamedCharacter = characters
    .map(character => ({
      character,
      position: getCharacterTerms(character).reduce((best, term) => {
        const index = source.toLocaleLowerCase().indexOf(term.toLocaleLowerCase());
        return index >= 0 && (best < 0 || index < best) ? index : best;
      }, -1)
    }))
    .filter(item => item.position >= 0)
    .sort((a, b) => a.position - b.position)[0]?.character || characters[0] || null;

  if (!firstNamedCharacter) return characters;

  const mainName = firstNamedCharacter.name;
  const hasMother = characters.some(character => getCharacterRole(character) === "mother");
  const hasFather = characters.some(character => getCharacterRole(character) === "father");

  for (const character of characters) {
    if (character.relationship) continue;

    const role = getCharacterRole(character);
    if (role === "mother" && character.id !== firstNamedCharacter.id) {
      character.relationship = "Mother of " + mainName;
    } else if (role === "father" && character.id !== firstNamedCharacter.id) {
      character.relationship = "Father of " + mainName;
    } else if (character.id === firstNamedCharacter.id && hasMother) {
      character.relationship = "Child of " + characters.find(item => getCharacterRole(item) === "mother").name;
    } else if (character.id === firstNamedCharacter.id && hasFather) {
      character.relationship = "Child of " + characters.find(item => getCharacterRole(item) === "father").name;
    }

    if (character.relationship) {
      character.appearanceLock = character.appearanceLock.replace(
        /Relationship: (?:Not specified)?/,
        "Relationship: " + character.relationship
      );
    }
  }

  return characters;
}

function findMainStoryCharacter(fullStory, characters) {
  const source = String(fullStory || "").toLocaleLowerCase();
  return characters
    .map(character => ({
      character,
      position: getCharacterTerms(character).reduce((best, term) => {
        const index = source.indexOf(term.toLocaleLowerCase());
        return index >= 0 && (best < 0 || index < best) ? index : best;
      }, -1)
    }))
    .filter(item => item.position >= 0)
    .sort((a, b) => a.position - b.position)[0]?.character || characters[0] || null;
}

function findCharactersInScene(sceneText, characters, mode, fullStory) {
  if (!characters.length) return [];
  if (mode === "character-first") return characters;

  const direct = characters.filter(character =>
    getCharacterTerms(character).some(term => containsTerm(sceneText, term))
  );
  const relationMatches = characters.filter(character =>
    relationshipTerms(character).some(term => containsTerm(sceneText, term))
  );
  const selected = new Map();
  for (const character of [...direct, ...relationMatches]) selected.set(character.id, character);

  // Resolve pronouns such as "उसके पिता", "उसे पता चला" and "उसे पढ़ाया"
  // to the main registered story character, while retaining explicitly named relatives.
  const text = String(sceneText || "");
  const hasProtagonistReference = /उसकी|उसका|उसके|अपनी|अपने|उसने|उसे|वह|वे|his|her|their|he|she|they/iu.test(text);
  if (hasProtagonistReference) {
    const protagonist = findMainStoryCharacter(fullStory, characters);
    if (protagonist) selected.set(protagonist.id, protagonist);
  }

  // A discovery about a relative involves both the person receiving the news
  // and the relative described by the story.
  if (/पता चला|मालूम हुआ|खबर मिली|learned|found out|was told|discovered|फोन करना|कॉल करना|संपर्क करना|(?:कम|कम ही)\s*फोन|फोन.{0,20}(?:करता|करती|किया|किए|करते|करती थी)|कॉल.{0,20}(?:करता|करती|किया|किए|करते)|call(?:ed|ing)?|phone(?:d|ing)?/iu.test(text)) {
    const protagonist = findMainStoryCharacter(fullStory, characters);
    if (protagonist) selected.set(protagonist.id, protagonist);
  }

  return [...selected.values()];
}

// ============================================
// LANGUAGE / STYLE / MODE
// ============================================

function getLanguageName(language) {
  const value = cleanText(language, "Hindi").toLowerCase();

  if (value.includes("bhojpuri")) return "Bhojpuri";
  if (value.includes("english")) return "English";

  return "Hindi";
}

function getStyleName(style) {
  const value = cleanText(style, "Realistic Cinematic").toLowerCase();

  if (value.includes("3d") || value.includes("cartoon")) {
    return "3D Cartoon Animation";
  }

  return "Realistic Cinematic";
}

function getModeName(mode) {
  const value = cleanText(mode, "story-first").toLowerCase();

  return value === "character" || value === "character-first"
    ? "character-first"
    : "story-first";
}

// ============================================
// DIALOGUE
// ============================================

function extractDialogueLines(text) {
  const source = String(text || "");

  const pattern =
    /“([^”]+)”|‘([^’]+)’|"([^"]+)"|'([^']+)'|「([^」]+)」|『([^』]+)』|«([^»]+)»/gu;

  const results = [];
  let match;

  while ((match = pattern.exec(source)) !== null) {
    const spoken = match.slice(1).find(Boolean);
    if (spoken && spoken.trim()) results.push(spoken.trim());
  }

  return results;
}

function findDialogueSpeaker(source, dialogue, characters) {
  if (!characters.length) return null;
  const full = String(source || "");
  const position = full.indexOf(dialogue);
  if (position < 0) return null;
  const before = full.slice(Math.max(0, position - 220), position);
  const after = full.slice(position + dialogue.length, position + dialogue.length + 140);
  const candidates = [];

  for (const character of characters) {
    for (const term of getCharacterTerms(character)) {
      const escaped = escapeRegex(term);
      const beforePattern = new RegExp(
        `${escaped}\\s*(?:ने\\s+)?(?:said|says|asked|asks|replied|replies|shouted|whispered|answered|कहा|बोला|बोली|पूछा|चिल्लाया|चिल्लाई|बताया|उत्तर\\s+दिया)\\s*[,;:।!?—–-]*[\\s“‘"'«「『]*$`,
        "iu"
      );
      const beforeMatch = beforePattern.exec(before);
      if (beforeMatch) candidates.push({ character, score: 300 + beforeMatch.index });

      // Hindi often places the listener between the speaker and the speech verb:
      // "राजू ने माँ से कहा, ...". Match the grammatical speaker, not the nearest name.
      const hindiBeforePattern = new RegExp(
        `${escaped}\\s+ने\\s*[^.!?।]{0,80}?(?:कहा|बोला|बोली|पूछा|चिल्लाया|चिल्लाई|बताया|उत्तर\\s+दिया)\\s*[,;:।!?—–-]*[\\s“‘"'«「『]*$`,
        "iu"
      );
      const hindiBeforeMatch = hindiBeforePattern.exec(before);
      if (hindiBeforeMatch) {
        candidates.push({ character, score: 400 + hindiBeforeMatch.index });
      }

      const afterPattern = new RegExp(
        `^[\\s”’"'»」』,;:।.!?—–-]*${escaped}(?:(?:\\s+(?:said|says|asked|asks|replied|replies|shouted|whispered|answered))|(?:\\s+ने\\s+(?:कहा|बोला|बोली|पूछा|चिल्लाया|चिल्लाई|बताया)))?`,
        "iu"
      );
      if (afterPattern.test(after)) candidates.push({ character, score: 220 });

      // English dialogue can put the speech verb before the speaker:
      // “Hello,” said Alex. “Goodbye,” replied Sara.
      const afterVerbPattern = new RegExp(
        `^[\\s”’"'»」』,;:।.!?—–-]*(?:said|says|asked|asks|replied|replies|shouted|whispered|answered)\\s+${escaped}\\b`,
        "iu"
      );
      if (afterVerbPattern.test(after)) {
        candidates.push({ character, score: 260 });
      }
    }
  }

  if (candidates.length) {
    candidates.sort((a, b) => b.score - a.score);
    return candidates[0].character;
  }
  return null;
}

function createDialogueRecords(text, characters, speakerSource = text) {
  return extractDialogueLines(text).map(dialogue => {
    const character = findDialogueSpeaker(speakerSource, dialogue, characters);
    return {
      speaker: character ? character.name : "Unknown Speaker",
      speakerId: character ? character.id : null,
      characterId: character ? character.id : null,
      speakerResolved: Boolean(character),
      text: dialogue,
      type: "dialogue"
    };
  });
}

function extractDialogue(text) {
  return extractDialogueLines(text).join("\n");
}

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
// STORY-AWARE VISUAL ACTIONS
// ============================================

function getStoryCategory(text) {
  const value = String(text || "").toLowerCase();

  if (/बीमार|बुखार|अस्पताल|इलाज|दवा|डॉक्टर|sick|ill|hospital|medicine|doctor/u.test(value)) {
    return "illness";
  }

  if (/गरीब|गरीबी|पैसा नहीं|भूखा|झोपड़ी|poor|poverty|hungry/u.test(value)) {
    return "poverty";
  }

  if (/मेहनत|काम करता|काम करती|मजदूरी|कमाता|कमाती|काम पर|work|working|labor/u.test(value)) {
    return "work";
  }

  if (/रोया|रोई|आँसू|आंसू|दुख|उदास|cry|sad|tears/u.test(value)) {
    return "sadness";
  }

  if (/खुश|मुस्क|हँस|हंस|happy|smile|laugh/u.test(value)) {
    return "happiness";
  }

  if (/मिला|मिली|मिलता|मिलती|found|finds|discovers/u.test(value)) {
    return "discovery";
  }

  if (/घर|कमरा|आँगन|आंगन|गाँव|गांव|घर में|home|room|village/u.test(value)) {
    return "home";
  }

  return "general";
}

const COVERAGE_ACTIONS = [
  "Begin with a clear establishing composition that shows the situation.",
  "Show the character naturally within the setting, using believable body language.",
  "Focus on a meaningful visual detail that supports the supplied story moment.",
  "Capture the character's facial reaction and emotional response.",
  "Show the environment and the character's relationship to the surroundings."
];

function getSceneAction(text, coverageIndex) {
  const category = getStoryCategory(text);
  const coverage = COVERAGE_ACTIONS[
    coverageIndex % COVERAGE_ACTIONS.length
  ];

  const actions = {
    illness: [
      "Show the sick person's condition in a calm, respectful way.",
      "Focus on the person's tired expression and resting posture.",
      "Show a close visual detail of the quiet recovery environment.",
      "Capture the concern and emotion connected to the illness.",
      "Frame the person and surroundings to communicate the situation."
    ],
    poverty: [
      "Establish the modest surroundings without exaggerating the situation.",
      "Show the character in the simple environment described by the story.",
      "Focus on realistic details that communicate limited resources.",
      "Capture the character's thoughtful or concerned expression.",
      "Show the character within the surroundings using natural movement."
    ],
    work: [
      "Show the character preparing for or continuing the work described in the story.",
      "Focus on the character's hands, posture and effort while working.",
      "Show a wider view of the work environment without inventing a specific job.",
      "Capture the character's tired but determined expression.",
      "Show the character continuing the same effort in a natural cinematic composition."
    ],
    sadness: [
      "Capture the character's sadness through restrained facial expression.",
      "Focus on the eyes and subtle emotional body language.",
      "Show the character quietly reacting to the situation.",
      "Use a close composition to emphasize the emotional moment.",
      "Hold on the character's natural emotional response."
    ],
    happiness: [
      "Capture a natural smile and relaxed body language.",
      "Show the character responding warmly to the moment.",
      "Focus on the expression and small gestures of happiness.",
      "Show a wider view of the positive atmosphere.",
      "Use a gentle cinematic composition to hold the happy moment."
    ],
    discovery: [
      "Show the character noticing the object or situation described in the story.",
      "Focus on the character's attention and reaction.",
      "Use a close view of the relevant story detail without adding new objects.",
      "Capture the character considering what has been discovered.",
      "Show the discovery moment clearly from a different visual perspective."
    ],
    home: [
      "Establish the home environment described in the story.",
      "Show the character moving naturally within the home setting.",
      "Focus on a relevant detail of the surroundings.",
      "Capture the character's expression in the familiar environment.",
      "Show the relationship between the character and the home setting."
    ],
    general: [
      "Show the supplied story moment with a clear, natural action.",
      "Focus on the character's posture, gestures and expression.",
      "Use a close visual detail that supports the story moment.",
      "Show the environment connected to the story.",
      "Capture the moment with a coherent cinematic composition."
    ]
  };

  const options = actions[category] || actions.general;
  const specificAction = options[coverageIndex % options.length];

  return specificAction + " " + coverage;
}

// ============================================
// CAMERA SYSTEM
// ============================================
const SHOT_TYPES = [
  "Establishing Wide Shot",
  "Medium Shot",
  "Close-Up",
  "Over-the-Shoulder Shot",
  "Wide Cinematic Shot",
  "Extreme Close-Up",
  "Medium Wide Shot",
  "Character Reaction Shot",
  "Environmental Detail Shot",
  "Cinematic Two-Shot"
];

const CAMERA_ANGLES = [
  "Eye-Level Angle",
  "Low Angle",
  "High Angle",
  "Over-the-Shoulder Angle",
  "Three-Quarter Angle",
  "Side Profile Angle"
];

const CAMERA_MOVEMENTS = [
  "Slow cinematic push-in",
  "Gentle tracking movement",
  "Slow pan across the environment",
  "Stable camera with subtle motion",
  "Smooth side tracking shot",
  "Slow cinematic pull-back",
  "Gentle dolly movement",
  "Natural handheld cinematic movement"
];

function getShotType(index, coverageIndex) {
  return SHOT_TYPES[(index + coverageIndex) % SHOT_TYPES.length];
}

function getCameraAngle(index, coverageIndex) {
  return CAMERA_ANGLES[(index + coverageIndex) % CAMERA_ANGLES.length];
}

function getCameraDirection(index, coverageIndex) {
  return CAMERA_MOVEMENTS[(index + coverageIndex) % CAMERA_MOVEMENTS.length];
}

// ============================================
// LIGHTING / ENVIRONMENT / EXPRESSION
// ============================================

function getLighting(index, style, category) {
  if (style === "3D Cartoon Animation") {
    const cartoon = [
      "Soft colorful studio lighting",
      "Warm animated golden-hour lighting",
      "Bright family-friendly cinematic lighting",
      "Soft dramatic animated lighting"
    ];

    return cartoon[index % cartoon.length];
  }

  if (category === "illness" || category === "sadness") {
    return [
      "Soft natural window lighting",
      "Gentle cinematic low-key lighting",
      "Muted natural indoor lighting"
    ][index % 3];
  }

  if (category === "happiness") {
    return [
      "Warm natural sunlight",
      "Soft golden-hour lighting",
      "Bright gentle cinematic lighting"
    ][index % 3];
  }

  return [
    "Natural cinematic lighting",
    "Soft directional key light",
    "Moody dramatic practical lighting",
    "Warm golden-hour lighting",
    "Soft natural window lighting",
    "Cinematic low-key lighting"
  ][index % 6];
}

function getEnvironment(style, category) {
  if (style === "3D Cartoon Animation") {
    return "Detailed high-quality stylized 3D animated environment, expressive colors, realistic shadows and polished 3D textures.";
  }

  if (category === "home" || category === "illness") {
    return "Believable modest indoor environment with natural textures, realistic shadows and cinematic depth of field. Do not add unsupported story details.";
  }

  if (category === "poverty") {
    return "Believable modest surroundings, natural textures, realistic shadows and cinematic depth of field. Avoid stereotypes or exaggerated misery.";
  }

  return "Photorealistic real-world environment, natural textures, realistic shadows, cinematic depth of field and believable surroundings.";
}

function getExpression(text) {
  const value = String(text || "").toLowerCase();

  if (/रोया|रोई|आँसू|आंसू|दुख|उदास|बीमार|परेशान|cry|sad|tears|sick/u.test(value)) {
    return "Sad, concerned or tired expression as appropriate to the story moment.";
  }

  if (/हँस|हंस|मुस्क|खुश|प्रसन्न|smile|laugh|happy/u.test(value)) {
    return "Warm natural smiling expression.";
  }

  if (/गुस्सा|क्रोध|नाराज़|नाराज|angry|furious/u.test(value)) {
    return "Angry and intense expression.";
  }

  if (/डर|भय|घबरा|scared|afraid|fear/u.test(value)) {
    return "Fearful and concerned expression.";
  }

  if (/मेहनत|काम करता|काम करती|मजदूरी|work|working/u.test(value)) {
    return "Focused and determined expression.";
  }

  return "Natural facial expression matching the story moment.";
}

// ============================================
// VISUAL PROMPT GENERATOR
// ============================================

function createVisualPrompt(data) {
  const characterDetails = data.characters.length
    ? data.characters.map(character => character.appearanceLock).join("\n")
    : "No registered character is explicitly identified in this scene. Do not introduce unnecessary new characters.";

  return [
    "AJAY AI STUDIO CINEMA AI 5.7",
    "SCENE NUMBER: " + data.sceneNumber,
    "MOVIE STYLE: " + data.style,
    "LANGUAGE: " + data.language,
    "",
    "ORIGINAL STORY MOMENT:",
    data.storySegment,
    "",
    "SCENE COVERAGE:",
    data.coverage,
    "",
    "SCENE ACTION:",
    data.sceneAction,
    "",
    "CHARACTER APPEARANCE LOCK:",
    characterDetails,
    "",
    "CAMERA SHOT: " + data.shotType,
    "CAMERA ANGLE: " + data.cameraAngle,
    "CAMERA MOVEMENT: " + data.cameraDirection,
    "LIGHTING: " + data.lighting,
    "ENVIRONMENT: " + data.environment,
    "FACIAL EXPRESSION: " + data.expression,
    "",
    "IMPORTANT INSTRUCTIONS:",
    "Create one coherent cinematic scene.",
    "Keep the scene faithful to the original story moment.",
    "Do not invent new plot events, locations, jobs, objects or dialogue.",
    "Do not translate or invent spoken dialogue.",
    "Use the scene action as visual direction, not as a new plot event.",
    "Keep faces, age, hairstyle, clothes and body proportions consistent.",
    "Maintain visual continuity between connected scenes.",
    "Use natural body movements and realistic expressions.",
    "Avoid subtitles, captions, logos, watermarks and random extra characters.",
    "Use high-quality cinematic composition and detailed visuals."
  ].join("\n");
}

// ============================================
// MAIN CINEMA AI SCENE PLANNER 5.7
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
    throw new Error("Story is too long. Maximum 20000 characters.");
  }

  const duration = Number(durationMinutes);

  if (!ALLOWED_DURATIONS.includes(duration)) {
    throw new Error("Movie duration must be 1, 2 or 5 minutes.");
  }

  const settings = options && typeof options === "object"
    ? options
    : {};

  const style = getStyleName(settings.style);
  const language = getLanguageName(settings.language);
  const mode = getModeName(settings.mode || settings.cinemaMode);

  const characterProfiles = inferCharacterRelationships(
    story.trim(),
    normalizeCharacters(characters)
  );

  const totalScenes = duration * 10;
  const totalDurationSeconds = duration * 60;

  const storyMoments = createStoryMoments(
    story.trim(),
    totalScenes
  );

  const scenes = storyMoments.map((moment, index) => {
    const sceneNumber = index + 1;

    const startTimeSeconds = index * SCENE_DURATION_SECONDS;
    const endTimeSeconds = startTimeSeconds + SCENE_DURATION_SECONDS;

    const segment = moment.text;
    const category = getStoryCategory(segment);

    const sceneCharacters = findCharactersInScene(
      segment,
      characterProfiles,
      mode,
      story
    );

    const shotType = getShotType(index, moment.coverageIndex);
    const cameraAngle = getCameraAngle(index, moment.coverageIndex);
    const cameraDirection = getCameraDirection(index, moment.coverageIndex);

    const lighting = getLighting(index, style, category);
    const environment = getEnvironment(style, category);
    const facialExpression = getExpression(segment);

    const sceneAction = getSceneAction(
      segment,
      moment.coverageIndex
    );

    const isFirstSceneForMoment = !storyMoments
      .slice(0, index)
      .some(previous => previous.momentIndex === moment.momentIndex);

    // Do not repeat the same spoken line in every coverage scene.
    const dialogue = isFirstSceneForMoment
      ? extractDialogue(segment)
      : "";

    const dialogueLines = isFirstSceneForMoment
      ? createDialogueRecords(segment, characterProfiles, story)
      : [];

    const narrationText = extractNarration(segment);

    const visualPrompt = createVisualPrompt({
      sceneNumber,
      style,
      language,
      storySegment: segment,
      coverage: moment.coverage,
      sceneAction,
      characters: sceneCharacters,
      shotType,
      cameraAngle,
      cameraDirection,
      lighting,
      environment,
      expression: facialExpression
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

      storyMomentIndex: moment.momentIndex,
      sceneCoverage: moment.coverage,
      repeatedStoryMoment: moment.repeatedMoment,

      visualBeat: moment.coverage,
      sceneAction,

      narrationText,
      dialogue,
      dialogueLines,
      dialogueCount: dialogueLines.length,

      dialogueSpeakers: [
        ...new Set(dialogueLines.map(line => line.speaker))
      ],

      dialogueLanguage: language,

      shotType,
      cameraAngle,
      cameraDirection,
      lighting,
      environment,
      facialExpression,
      visualStyle: style,

      charactersInScene: sceneCharacters.map(character => character.name),
      characterIdsInScene: sceneCharacters.map(character => character.id),

      characterAppearance: sceneCharacters.map(character => ({
        id: character.id,
        name: character.name,
        age: character.age,
        gender: character.gender,
        relationship: character.relationship,
        face: character.face,
        hair: character.hair,
        clothes: character.clothes,
        personality: character.personality,
        appearanceLock: character.appearanceLock,
        consistencyInstructions: character.consistencyInstructions
      })),

      maintainCharacterConsistency: true,

      continuityInstructions:
        "Maintain the same character identity, face, hairstyle, clothes, age, body proportions, environment and visual style across connected scenes. Keep story events in chronological order; do not invent missing plot events or change established relationships.",
      previousSceneNumber: index > 0 ? index : null,
      nextSceneNumber: index < totalScenes - 1 ? index + 2 : null,
      storyCoverageStatus: "Mapped to original story moment " + (moment.momentIndex + 1),

      visualPrompt
    };
  });

  const totalDialogues = scenes.reduce(
    (total, scene) => total + scene.dialogueCount,
    0
  );

  const uniqueStoryMoments = new Set(
    storyMoments.map(moment => moment.text)
  ).size;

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
        mode === "character-first" ? "Character First" : "Story First",

      totalScenes,
      totalDurationSeconds,
      totalCharacters: characterProfiles.length,
      totalDialogues,
      uniqueStoryMoments,
      storyCoverageComplete: true,
      storyCoverageMethod: "All extracted story moments are mapped in original order; adjacent moments are grouped only when they exceed the available scene count.",
      continuityLinkedScenes: totalScenes,
      sceneExpansion: "cinematic-coverage",
      externalApiUsed: false,
      creditsUsed: 0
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
