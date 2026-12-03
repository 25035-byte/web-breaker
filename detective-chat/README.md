# Détective — « To IA or not to BE » (Frontend React)

Chatbot détective espiègle qui interroge le visiteur (5 à 8 réponses) pour deviner s'il est humain ou IA.
FR par défaut, EN via le bouton FR / EN de l'en-tête.

## Lancer la démo

```bash
npm install
npm run dev
```

Sans backend, un **détective simulé** (`src/api/detectiveApi.js`) répond localement.
Pour brancher le vrai backend : `VITE_DETECTIVE_API_URL=https://…/api/detective npm run dev`.

## Intégrer dans l'application

Copiez `src/` (ou le dossier `components/`, `hooks/`, `i18n/`, `api/`, `styles/`) puis :

```jsx
import DetectiveChat from './components/DetectiveChat.jsx';

<DetectiveChat
  apiUrl="/api/detective"     // optionnel : sans lui → mock
  defaultLang="fr"            // 'fr' | 'en'
  minAnswers={5}
  maxAnswers={8}
  variant="section"           // 'section' | 'widget' (compact, pour modale / bulle)
  onVerdict={(v) => …}
/>
```

Toutes les classes CSS sont préfixées `.dc-` ; les couleurs se règlent via les variables en tête de `styles/detective.css`.

## Structure

| Fichier | Rôle |
|---|---|
| `components/DetectiveChat.jsx` | Composant racine (fournit la langue, orchestre tout) |
| `components/ChatHeader.jsx` | Avatar, titre, bascule FR / EN |
| `components/ProgressCounter.jsx` | Compteur 5→8 réponses + « Quitter l'interrogatoire » (avec confirmation) |
| `components/ChatWindow.jsx` | Fil de messages, zone de saisie, détection du collage |
| `components/MessageBubble.jsx` / `TypingIndicator.jsx` | Bulles détective / visiteur, indicateur de réflexion |
| `components/VerdictCard.jsx` | Conclusion, suspicion, incertitude, indices, bouton « Recommencer » |
| `hooks/useInputSignals.js` | Signaux d'interface (temps de réponse, frappes, corrections, copier-coller) |
| `hooks/useInterrogation.js` | État de la partie et appels au backend |
| `api/detectiveApi.js` | Client HTTP + contrat du payload + mock |
| `i18n/` | Textes FR / EN |

## Payload envoyé à chaque message (POST JSON)

```json
{
  "sessionId": "uuid",
  "type": "answer",
  "lang": "fr",
  "turn": 3,
  "message": "texte du visiteur",
  "signals": {
    "responseTimeMs": 8421,
    "timeToFirstKeyMs": 2100,
    "typingDurationMs": 6321,
    "keystrokes": 54,
    "corrections": 3,
    "pasteDetected": false,
    "pasteCount": 0,
    "pastedChars": 0,
    "charCount": 51
  },
  "sentAt": "2026-12-03T21:14:00.000Z"
}
```

`type: "quit"` (avec `signals: null`) est envoyé quand le visiteur quitte l'interrogatoire.

Réponse attendue :

```json
{
  "reply": "prochaine réplique du détective",
  "done": false,
  "verdict": {
    "conclusion": "human | ai | uncertain",
    "suspicion": 72,
    "uncertainty": 30,
    "clues": ["Copier-coller repéré…"],
    "summary": "Trop rapide, trop lisse…"
  }
}
```
