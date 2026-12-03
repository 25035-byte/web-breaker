import { useLang } from '../i18n/LanguageContext.jsx';
import { DetectiveGlyph } from './icons.jsx';

export default function ChatHeader() {
  const { t, lang, setLang } = useLang();

  return (
    <header className="dc-header">
      <div className="dc-identity">
        <div className="dc-avatar" aria-hidden="true">
          <DetectiveGlyph />
          <span className="dc-avatar-spark" />
        </div>
        <div className="dc-identity-copy">
          <div className="dc-eyebrow">
            <span className="dc-live-dot" />
            <span>{t.brand.caseLabel}</span>
          </div>
          <h2 className="dc-title">{t.brand.name}</h2>
          <p className="dc-tagline">{t.brand.tagline}</p>
        </div>
      </div>

      <div className="dc-header-actions">
        <span className="dc-status">{t.brand.status}</span>
        <div className="dc-lang" role="group" aria-label={t.language.label}>
          {['fr', 'en'].map((code) => (
            <button
              key={code}
              type="button"
              className={`dc-lang-btn ${lang === code ? 'is-active' : ''}`}
              aria-pressed={lang === code}
              aria-label={code === 'fr' ? 'Français' : 'English'}
              onClick={() => setLang(code)}
            >
              {t.language[code]}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
