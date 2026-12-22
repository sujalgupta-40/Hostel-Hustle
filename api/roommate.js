/**
 * Vercel-compatible serverless function for Rahul (the AI hostel roommate).
 * Reads GEMINI_API_KEY exclusively from server-side environment variables.
 * Never exposes API keys to frontend JavaScript.
 */

const DEFAULT_MODEL = 'gemini-2.0-flash';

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
  const remainingTime = clampNum(context?.remainingTime, 0, 300, 180);
  const objective = sanitizeText(context?.objective, 120, 'Complete assignment before midnight.');
  const history = Array.isArray(context?.previousInteractions)
    ? context.previousInteractions.slice(-5).map((item) => sanitizeText(item, 60, '')).filter(Boolean)
    : [];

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
- Remaining Time: ${remainingTime} seconds (out of 300)
- Current Objective: ${objective}
- Recent interactions: ${history.length > 0 ? history.join(' | ') : 'None yet'}

Rules:
- Tailor Rahul's dialogue to the player's actual energy, focus, productivity, and remaining time.
- Provide EXACTLY 3 meaningful choices with realistic, balanced tradeoffs.
- Keep text punchy, natural, Indian/campus-hostel-flavored English ("bro", "canteen", "chai", "Maggi", "Wi-Fi", etc. — tasteful & funny).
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
      "effects": { "energy": 0, "focus": 0, "productivity": 0, "time": -12 }
    },
    { "id": "opt2", "label": "...", "description": "...", "outcome": "...", "effects": { "energy": 0, "focus": 0, "productivity": 0, "time": -8 } },
    { "id": "opt3", "label": "...", "description": "...", "outcome": "...", "effects": { "energy": 0, "focus": 0, "productivity": 0, "time": -5 } }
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
