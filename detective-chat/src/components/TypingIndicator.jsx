import { useLang } from '../i18n/LanguageContext.jsx';
import { DetectiveGlyph } from './icons.jsx';

export default function TypingIndicator() {
  const { t } = useLang();

  return (
    <div className="dc-row dc-row-detective" role="status" aria-label={t.chat.thinking}>
      <div className="dc-bubble-avatar" aria-hidden="true">
        <DetectiveGlyph />
      </div>
      <div className="dc-typing-wrap">
        <span className="dc-bubble-author">{t.chat.detective}</span>
        <div className="dc-bubble dc-bubble-detective dc-typing">
          <span className="dc-typing-label">{t.chat.thinking}</span>
          <span className="dc-typing-dots" aria-hidden="true">
            <span className="dc-dot" />
            <span className="dc-dot" />
            <span className="dc-dot" />
          </span>
        </div>
      </div>
    </div>
  );
}
