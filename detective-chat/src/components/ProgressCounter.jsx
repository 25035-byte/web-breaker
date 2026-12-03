import { useEffect, useRef, useState } from 'react';
import { useLang } from '../i18n/LanguageContext.jsx';
import { ExitIcon, SparkIcon } from './icons.jsx';

export default function ProgressCounter({ answers, min, max, onQuit, disabled }) {
  const { t } = useLang();
  const [confirming, setConfirming] = useState(false);
  const confirmRef = useRef(null);
  const quitRef = useRef(null);

  useEffect(() => {
    if (confirming) confirmRef.current?.focus();
  }, [confirming]);

  useEffect(() => {
    if (!confirming) return undefined;

    function closeOnEscape(event) {
      if (event.key !== 'Escape') return;
      setConfirming(false);
      requestAnimationFrame(() => quitRef.current?.focus());
    }

    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [confirming]);

  return (
    <div className="dc-progress">
      <div className="dc-progress-main">
        <div className="dc-progress-copy">
          <span className="dc-progress-count" aria-live="polite">
            {t.progress.label(answers, max)}
          </span>
          <span className="dc-progress-hint">
            <SparkIcon />
            {t.progress.hint(min)}
          </span>
        </div>

        <ol
          className="dc-steps"
          role="progressbar"
          aria-label={t.progress.label(answers, max)}
          aria-valuemin={0}
          aria-valuemax={max}
          aria-valuenow={answers}
        >
          {Array.from({ length: max }, (_, index) => {
            const isDone = index < answers;
            const isThreshold = index === min - 1;
            const isBonus = index >= min;
            return (
              <li
                key={index}
                className={[
                  'dc-step',
                  isDone ? 'is-done' : '',
                  isThreshold ? 'is-threshold' : '',
                  isBonus ? 'is-bonus' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                title={
                  isThreshold ? t.progress.threshold : t.progress.step(index + 1)
                }
              >
                <span className="dc-step-fill" />
              </li>
            );
          })}
        </ol>
      </div>

      <div className="dc-progress-actions">
        {!confirming ? (
          <button
            ref={quitRef}
            type="button"
            className="dc-btn dc-btn-quit"
            onClick={() => setConfirming(true)}
            disabled={disabled}
          >
            <ExitIcon />
            <span className="dc-quit-long">{t.progress.quit}</span>
            <span className="dc-quit-short">{t.progress.quitShort}</span>
          </button>
        ) : (
          <div className="dc-quit-confirm" ref={confirmRef} tabIndex={-1}>
            <p>{t.progress.quitConfirm}</p>
            <div className="dc-quit-confirm-actions">
              <button
                type="button"
                className="dc-btn dc-btn-coral"
                onClick={() => {
                  setConfirming(false);
                  onQuit();
                }}
              >
                {t.progress.quitYes}
              </button>
              <button
                type="button"
                className="dc-btn dc-btn-ghost"
                onClick={() => {
                  setConfirming(false);
                  requestAnimationFrame(() => quitRef.current?.focus());
                }}
              >
                {t.progress.quitNo}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
