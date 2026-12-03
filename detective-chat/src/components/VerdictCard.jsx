import { useEffect, useId, useRef } from 'react';
import { useLang } from '../i18n/LanguageContext.jsx';
import {
  AiMark,
  CheckIcon,
  HumanMark,
  QuestionMark,
  RestartIcon,
  SparkIcon,
} from './icons.jsx';

const MARKS = {
  human: HumanMark,
  ai: AiMark,
  uncertain: QuestionMark,
};

function clamp(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.min(100, Math.round(number))) : 0;
}

export default function VerdictCard({ verdict, onRestart }) {
  const { t } = useLang();
  const cardRef = useRef(null);
  const titleId = useId();
  const conclusion = MARKS[verdict.conclusion] ? verdict.conclusion : 'uncertain';
  const Mark = MARKS[conclusion];
  const suspicion = clamp(verdict.suspicion);
  const uncertainty = clamp(verdict.uncertainty);
  const clues = Array.isArray(verdict.clues) ? verdict.clues : [];
  const summary = verdict.summary || t.verdict.tone[conclusion];

  useEffect(() => {
    cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    cardRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <article
      ref={cardRef}
      className={`dc-verdict dc-verdict-${conclusion}`}
      tabIndex={-1}
      aria-labelledby={titleId}
    >
      <span className="dc-verdict-orb dc-verdict-orb-one" aria-hidden="true" />
      <span className="dc-verdict-orb dc-verdict-orb-two" aria-hidden="true" />

      <header className="dc-verdict-head">
        <div className="dc-verdict-mark" aria-hidden="true">
          <Mark />
        </div>
        <div className="dc-verdict-heading">
          <p className="dc-verdict-kicker" id={titleId}>
            {t.verdict.title}
            <span className="dc-verdict-case">{t.verdict.caseClosed}</span>
            {verdict.abandoned && (
              <span className="dc-verdict-badge">{t.verdict.abandoned}</span>
            )}
          </p>
          <h3 className="dc-verdict-conclusion">{t.verdict.conclusion[conclusion]}</h3>
        </div>
      </header>

      <blockquote className="dc-verdict-summary">
        <SparkIcon />
        <p>{summary}</p>
      </blockquote>

      <div className="dc-verdict-meters">
        <div className="dc-meter">
          <div className="dc-meter-head">
            <span>{t.verdict.suspicion}</span>
            <strong>{suspicion}%</strong>
          </div>
          <div
            className="dc-meter-track"
            role="meter"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={suspicion}
            aria-label={t.verdict.suspicion}
          >
            <span
              className="dc-meter-fill dc-meter-suspicion"
              style={{ width: `${suspicion}%` }}
            />
          </div>
        </div>

        <div className="dc-meter">
          <div className="dc-meter-head">
            <span>{t.verdict.uncertainty}</span>
            <strong>±{uncertainty}%</strong>
          </div>
          <div
            className="dc-meter-track"
            role="meter"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={uncertainty}
            aria-label={t.verdict.uncertainty}
          >
            <span
              className="dc-meter-fill dc-meter-uncertainty"
              style={{ width: `${uncertainty}%` }}
            />
          </div>
          <p className="dc-meter-note">{t.verdict.uncertaintyNote}</p>
        </div>
      </div>

      <section className="dc-clues">
        <h4>{t.verdict.clues}</h4>
        {clues.length > 0 ? (
          <ul>
            {clues.map((clue, index) => (
              <li key={`${clue}-${index}`}>
                <span className="dc-clue-check" aria-hidden="true">
                  <CheckIcon />
                </span>
                <span>{clue}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="dc-clues-empty">{t.verdict.noClues}</p>
        )}
      </section>

      <button type="button" className="dc-btn dc-btn-restart" onClick={onRestart}>
        <RestartIcon />
        {t.verdict.restart}
      </button>
    </article>
  );
}
