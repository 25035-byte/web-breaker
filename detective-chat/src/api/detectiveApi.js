export function newSessionId() {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `s-${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}

export async function sendToDetective(apiUrl, payload, { signal } = {}) {
  if (!apiUrl) return mockDetective(payload);

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    throw new Error(`Detective API responded with ${response.status}`);
  }

  return response.json();
}

const histories = new Map();

const QUESTIONS = {
  fr: [
    "Intéressant. Et si vous deviez décrire l'odeur d'un lundi matin, ce serait quoi ?",
    'Racontez-moi votre pire honte de cour de récré. Je ne juge pas. Enfin… un peu.',
    "Combien font 17 × 23 ? Et non, ne sortez pas votre calculatrice intérieure trop vite.",
    'Quel est le dernier truc qui vous a fait rire bêtement, sans raison valable ?',
    'Écrivez-moi une phrase avec une faute volontaire. Les machines détestent ça.',
    'Si vous étiez un légume, lequel serait le plus vexé de vous ressembler ?',
    'Dernière chance : dites-moi un secret parfaitement inutile.',
  ],
  en: [
    'Interesting. If you had to describe the smell of a Monday morning, what would it be?',
    "Tell me about your most embarrassing playground moment. I won't judge. Well… a little.",
    "What's 17 × 23? And no, don't fire up your inner calculator too fast.",
    'What was the last thing that made you laugh for no good reason?',
    'Write me a sentence with a deliberate typo. Machines hate that.',
    'If you were a vegetable, which one would be most offended to resemble you?',
    'Last chance: tell me a perfectly useless secret.',
  ],
};

const CLUES = {
  fr: {
    paste: 'Copier-coller repéré — on ne colle pas sa personnalité.',
    fast: 'Réponses longues tapées à une vitesse surhumaine.',
    long: 'Phrases impeccables, un peu trop polies pour être honnêtes.',
    short: 'Réponses brèves et spontanées, très humain.',
    slow: 'Hésitations et ratures — la marque des mortels.',
    typo: "Quelques fautes : l'imperfection, ça rassure.",
    playful: 'Un humour bancal et assumé. Suspect, mais humain.',
  },
  en: {
    paste: "Copy-paste spotted — you don't paste a personality.",
    fast: 'Long answers typed at superhuman speed.',
    long: 'Flawless sentences, a little too polite to be honest.',
    short: 'Short, spontaneous answers — very human.',
    slow: 'Hesitations and corrections — the mark of mortals.',
    typo: 'A few typos: imperfection is reassuring.',
    playful: 'A wobbly, self-aware sense of humour. Suspicious, but human.',
  },
};

const SUMMARIES = {
  fr: {
    ai: "Trop rapide, trop lisse, trop parfait. Je parierais une loupe sur une IA.",
    human:
      "Des hésitations, du chaos, un brin d'absurde : vous avez l'air délicieusement humain.",
    uncertain:
      'Vous êtes une énigme. Humain fatigué ou IA maladroite ? Mon flair hésite.',
  },
  en: {
    ai: "Too fast, too smooth, too perfect. I'd bet a magnifying glass you're an AI.",
    human: 'Hesitation, chaos, a dash of absurdity: you seem delightfully human.',
    uncertain: "You're an enigma. Tired human or clumsy AI? My instincts waver.",
  },
};

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

async function mockDetective(payload) {
  await wait(850 + Math.random() * 900);

  const { sessionId, type, lang, turn, message, signals, minAnswers = 5, maxAnswers = 8 } =
    payload;
  const locale = lang === 'en' ? 'en' : 'fr';
  const history = histories.get(sessionId) ?? [];

  if (type === 'answer') {
    history.push({ message, signals });
    histories.set(sessionId, history);
  }

  const reachedMinimum = turn >= minAnswers;
  const reachedMaximum = turn >= maxAnswers;
  const earlyVerdict = reachedMinimum && Math.random() < 0.38;

  if (type === 'quit' || reachedMaximum || earlyVerdict || turn >= 7) {
    const verdict = buildVerdict(history, locale, type === 'quit');
    histories.delete(sessionId);

    const reply =
      locale === 'fr'
        ? type === 'quit'
          ? 'Vous partez déjà ? Voici tout de même mes notes, forcément incomplètes.'
          : "J'en ai assez entendu. Mon carnet est plein. Voici mon verdict."
        : type === 'quit'
          ? 'Leaving already? Here are my notes anyway, incomplete as they are.'
          : "I've heard enough. My notebook is full. Here is my verdict.";

    return { reply, done: true, verdict };
  }

  const questions = QUESTIONS[locale];
  return {
    reply: questions[(turn - 1) % questions.length],
    done: false,
  };
}

function buildVerdict(history, lang, abandoned) {
  const cluesText = CLUES[lang];
  const clues = new Set();
  let score = 49;

  for (const { message = '', signals } of history) {
    if (!signals) continue;

    const typingSeconds = signals.typingDurationMs / 1000;
    const charsPerSecond = typingSeconds > 0 ? signals.keystrokes / typingSeconds : 0;

    if (signals.pasteDetected) {
      score += 16;
      clues.add(cluesText.paste);
    }

    if (message.length > 120 && charsPerSecond > 11) {
      score += 12;
      clues.add(cluesText.fast);
    }

    if (message.length > 190 && /[.;:]$/.test(message.trim())) {
      score += 7;
      clues.add(cluesText.long);
    }

    if (message.length < 55 && !signals.pasteDetected) {
      score -= 7;
      clues.add(cluesText.short);
    }

    if (signals.corrections > 3) {
      score -= 6;
      clues.add(cluesText.slow);
    }

    if (/\b(sa va|jsp|mdr|lol|ptdr|tkt|ouais|bof|haha)\b/i.test(message)) {
      score -= 6;
      clues.add(cluesText.typo);
    }

    if (/[!?]{2,}|[:;]-?[)(]/i.test(message)) {
      score -= 4;
      clues.add(cluesText.playful);
    }
  }

  const suspicion = clamp(Math.round(score), 4, 96);
  const conclusion = suspicion >= 62 ? 'ai' : suspicion <= 38 ? 'human' : 'uncertain';
  const central = Math.abs(50 - suspicion) < 15;
  const missingAnswers = Math.max(0, 5 - history.length);
  const uncertainty = clamp(
    Math.round((central ? 54 : 27) + (abandoned ? 18 : 0) + missingAnswers * 4),
    8,
    92
  );

  return {
    conclusion,
    suspicion,
    uncertainty,
    clues: [...clues].slice(0, 5),
    summary: SUMMARIES[lang][conclusion],
    abandoned,
  };
}
