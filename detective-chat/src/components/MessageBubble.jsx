import { useLang } from '../i18n/LanguageContext.jsx';
import { ClockIcon, DetectiveGlyph, PasteIcon } from './icons.jsx';

function formatSeconds(milliseconds, locale) {
  const seconds = Math.max(0.1, milliseconds / 1000);
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: 1,
    minimumFractionDigits: 0,
  }).format(seconds);
}

export default function MessageBubble({ message }) {
  const { t } = useLang();
  const isDetective = message.role === 'detective';
  const content = message.i18nKey ? t.messages[message.i18nKey] : message.text;
  const signals = message.signals;
  const author = isDetective ? t.chat.detective : t.chat.you;

  return (
    <div className={`dc-row ${isDetective ? 'dc-row-detective' : 'dc-row-user'}`}>
      {isDetective && (
        <div className="dc-bubble-avatar" aria-hidden="true">
          <DetectiveGlyph />
        </div>
      )}

      <div className="dc-bubble-wrap">
        <span className="dc-bubble-author">{author}</span>
        <div className={`dc-bubble ${isDetective ? 'dc-bubble-detective' : 'dc-bubble-user'}`}>
          <span className="dc-sr-only">{author} : </span>
          <span className="dc-bubble-text">{content}</span>
        </div>

        {!isDetective && signals && (
          <div className="dc-bubble-signals">
            <span
              className="dc-signal-chip"
              title={t.chat.responseTime}
            >
              <ClockIcon />
              {signals.responseTimeMs != null
                ? t.chat.seconds(formatSeconds(signals.responseTimeMs, t.locale))
                : '—'}
            </span>
            {signals.pasteDetected && (
              <span className="dc-signal-chip dc-signal-chip-paste">
                <PasteIcon />
                {t.chat.pasteShort}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
