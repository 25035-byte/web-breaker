import { LanguageProvider, useLang } from '../i18n/LanguageContext.jsx';
import { useInterrogation } from '../hooks/useInterrogation.js';
import ChatHeader from './ChatHeader.jsx';
import ChatWindow from './ChatWindow.jsx';
import ProgressCounter from './ProgressCounter.jsx';
import VerdictCard from './VerdictCard.jsx';
import '../styles/detective.css';

export default function DetectiveChat({
  defaultLang = 'fr',
  apiUrl,
  minAnswers = 5,
  maxAnswers = 8,
  variant = 'section',
  onVerdict,
  onQuit,
  className = '',
}) {
  return (
    <LanguageProvider defaultLang={defaultLang}>
      <DetectiveChatInner
        apiUrl={apiUrl}
        minAnswers={minAnswers}
        maxAnswers={maxAnswers}
        variant={variant}
        onVerdict={onVerdict}
        onQuit={onQuit}
        className={className}
      />
    </LanguageProvider>
  );
}

function DetectiveChatInner({
  apiUrl,
  minAnswers,
  maxAnswers,
  variant,
  onVerdict,
  onQuit,
  className,
}) {
  const { lang, t } = useLang();
  const game = useInterrogation({
    apiUrl,
    lang,
    minAnswers,
    maxAnswers,
    onVerdict,
    onQuit,
  });

  return (
    <section
      className={`dc-root dc-${variant} ${className}`.trim()}
      lang={lang}
      aria-label={t.brand.name}
    >
      <div className="dc-shell">
        <div className="dc-topline" aria-hidden="true" />
        <ChatHeader />
        <ProgressCounter
          answers={game.answers}
          min={minAnswers}
          max={maxAnswers}
          onQuit={game.quit}
          disabled={!!game.verdict}
        />
        <ChatWindow
          messages={game.messages}
          thinking={game.thinking}
          error={game.error}
          locked={!!game.verdict}
          onSend={game.sendAnswer}
        />
        {game.verdict && (
          <VerdictCard verdict={game.verdict} onRestart={game.restart} />
        )}
      </div>
    </section>
  );
}
