/**
 * Vercel-compatible serverless function for Rahul (the AI hostel roommate).
 * Reads GEMINI_API_KEY exclusively from server-side environment variables.
 * Never exposes API keys to frontend JavaScript.
 */

const DEFAULT_MODEL = 'gemini-2.0-flash';
const TOTAL_TIME_SECONDS = 600;
const MEMORY_ACTIONS = new Set([
  'accept_invitation',
  'decline_invitation',
  'accept_help',
  'socialise',
  'game',
  'other',
]);

function clampNum(value, min, max, fallback = 0) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function sanitizeText(value, maxLen, fallback) {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.replace(/\s+/g, ' ').trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLen);
}

function validateEventPayload(raw) {
  if (!raw || typeof raw !== 'object') {
    throw new Error('AI response was not a JSON object');
  }

  const title = sanitizeText(raw.title, 42, 'Roommate Knock');
  const situation = sanitizeText(raw.situation, 180, 'Rahul leans against the doorframe looking bored.');
  const dialogue = sanitizeText(raw.dialogue, 220, 'Bro, take a tiny break. You look like a zombie!');
  const rawChoices = Array.isArray(raw.choices) ? raw.choices : [];

  if (rawChoices.length < 3) {
    throw new Error('AI response must include 3 choices');
  }

  const choices = rawChoices.slice(0, 3).map((choice, idx) => {
    const fx = choice && typeof choice.effects === 'object' ? choice.effects : {};
    return {
      id: sanitizeText(choice?.id, 24, `choice_${idx + 1}`),
      label: sanitizeText(choice?.label, 48, `Option ${idx + 1}`),
      description: sanitizeText(choice?.description, 110, 'Respond to Rahul.'),
      outcome: sanitizeText(choice?.outcome, 160, 'Rahul nods and wanders back to the hallway.'),
      memoryAction: MEMORY_ACTIONS.has(choice?.memoryAction) ? choice.memoryAction : 'other',
      effects: {
        energy: clampNum(fx.energy, -25, 25, 0),
        focus: clampNum(fx.focus, -25, 25, 0),
        productivity: clampNum(fx.productivity, -10, 20, 0),
        time: clampNum(fx.time, -40, 0, -10),
      },
    };
  });

  return {
    id: `ai_${Date.now()}`,
    source: 'ai',
    title,
    situation,
    dialogue,
    choices,
  };
}

function extractJsonObject(text) {
  if (!text || typeof text !== 'string') return null;
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const match = trimmed.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]);
    } catch {
      return null;
    }
  }
}

function buildPrompt(context) {
  const energy = clampNum(context?.energy, 0, 100, 75);
  const focus = clampNum(context?.focus, 0, 100, 70);
  const productivity = clampNum(context?.productivity, 0, 100, 0);
  const remainingTime = clampNum(context?.remainingTime, 0, TOTAL_TIME_SECONDS, 360);
  const objective = sanitizeText(context?.objective, 120, 'Complete assignment before midnight.');
  const history = Array.isArray(context?.previousInteractions)
    ? context.previousInteractions.slice(-5).map((item) => sanitizeText(item, 60, '')).filter(Boolean)
    : [];
  const memory = context?.rahulMemory && typeof context.rahulMemory === 'object'
    ? context.rahulMemory
    : {};
  const memoryCount = (key) => clampNum(memory[key], 0, 1000, 0);
  const ignoredRahul = memoryCount('ignoredRahul');
  const emergenciesHelped = memoryCount('emergenciesHelped');
  const invitationsAccepted = memoryCount('invitationsAccepted');
  const gamingSessions = memoryCount('gamingSessions');
  const socialSessions = memoryCount('socialSessions');
  const helpAccepted = memoryCount('helpAccepted');
  const studySessions = memoryCount('studySessions');
  const memoryGuidance = [
    ignoredRahul >= 2 ? 'The player has turned you down repeatedly; be a little less pushy and gently acknowledge it.' : '',
    emergenciesHelped > 0 ? 'The player helped you during the hostel emergency; be more supportive and grateful.' : '',
    invitationsAccepted >= 2 ? 'The player often accepts invitations; offer a social or gaming invitation more often.' : '',
    gamingSessions > 0 || socialSessions > 0 ? 'Recall that you have already spent social time together; do not repeat the same activity.' : '',
    helpAccepted > 0 ? 'The player has accepted your help before; you can naturally offer useful help again.' : '',
    studySessions >= 4 ? 'Recognize the player’s consistent studying and occasionally encourage them.' : '',
    energy < 28 || focus < 28 ? 'The player is exhausted; consider suggesting a short break.' : '',
  ].filter(Boolean);

  return `You are generating ONE funny, relatable college hostel encounter for Rahul, the player's AI roommate in a 2D pixel-art game called "Hostel Hustle".

Rahul's personality:
- Friendly, talkative, slightly annoying college hostel roommate.
- Loves gaming, canteen snacks, chai, Maggi, cricket, borrowing chargers/laptops, and late-night gossip.
- Sometimes genuinely helpful (sharing notes, bringing snacks, motivating the player).
- Doesn't always realize how urgent the assignment deadline is.

Current player game state:
- Energy: ${energy}/100
- Focus: ${focus}/100
- Productivity (assignment progress): ${productivity}/100
- Remaining Time: ${remainingTime} seconds (out of ${TOTAL_TIME_SECONDS})
- Current Objective: ${objective}
- Recent interactions: ${history.length > 0 ? history.join(' | ') : 'None yet'}
- Persistent Rahul memory this game: ${memoryCount('interactions')} conversations, ${emergenciesHelped} emergency helps, ${ignoredRahul} ignored/declined approaches, ${invitationsAccepted} accepted invitations, ${gamingSessions} gaming sessions, ${socialSessions} social hangouts, ${helpAccepted} accepted offers of help, ${studySessions} completed study sessions.
- Behaviour guidance: ${memoryGuidance.length > 0 ? memoryGuidance.join(' ') : 'Keep Rahul friendly and react naturally to the current situation.'}

Rules:
- Tailor Rahul's dialogue to the player's actual energy, focus, productivity, and remaining time.
- Use the memory and recent interactions to acknowledge the player's behaviour naturally, without repeating a recent event.
- Provide EXACTLY 3 meaningful choices with realistic, balanced tradeoffs.
- Keep text punchy, natural, Indian/campus-hostel-flavored English ("bro", "canteen", "chai", "Maggi", "Wi-Fi", etc. — tasteful & funny).
- Each choice must include memoryAction. This is classification only, not a gameplay effect: use "accept_invitation", "decline_invitation", "accept_help", "socialise", "game", or "other" to describe the selected choice's intent.
- Return STRICT JSON ONLY (no markdown fences) matching this exact shape:
{
  "title": "Short 2-4 word event title",
  "situation": "One short sentence describing what Rahul is doing at the door.",
  "dialogue": "One or two short funny lines spoken by Rahul.",
  "choices": [
    {
      "id": "opt1",
      "label": "Short button label (3-6 words)",
      "description": "Brief hint of risk/reward",
      "outcome": "Funny 1-sentence result after picking this",
      "memoryAction": "other",
      "effects": { "energy": 0, "focus": 0, "productivity": 0, "time": -12 }
    },
    { "id": "opt2", "label": "...", "description": "...", "outcome": "...", "memoryAction": "other", "effects": { "energy": 0, "focus": 0, "productivity": 0, "time": -8 } },
    { "id": "opt3", "label": "...", "description": "...", "outcome": "...", "memoryAction": "other", "effects": { "energy": 0, "focus": 0, "productivity": 0, "time": -5 } }
  ]
}

Effect bounds:
- energy: integer between -20 and 20
- focus: integer between -20 and 20
- productivity: integer between -8 and 16
- time: integer between -35 and -4 (negative = seconds spent)`;
}

export async function generateRoommateEvent(context) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error('GEMINI_API_KEY is not configured');
    err.code = 'MISSING_KEY';
    throw err;
  }

  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: buildPrompt(context) }] }],
      generationConfig: {
        temperature: 0.9,
        maxOutputTokens: 600,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Gemini API failed (${response.status}): ${errText.slice(0, 140)}`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const parsed = extractJsonObject(text);
  if (!parsed) {
    throw new Error('Could not parse JSON from Gemini response');
  }

  return validateEventPayload(parsed);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }

  try {
    let body = req.body;
    if (typeof body === 'string') {
      body = JSON.parse(body || '{}');
    }

    const event = await generateRoommateEvent(body || {});
    res.status(200).json(event);
  } catch (error) {
    const status = error.code === 'MISSING_KEY' ? 503 : 502;
    res.status(status).json({
      error: error.message || 'AI roommate unavailable',
      fallbackRequired: true,
    });
  }
}
