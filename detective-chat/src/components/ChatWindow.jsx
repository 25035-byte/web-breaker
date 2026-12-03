import { useEffect, useRef, useState } from 'react';
import { useLang } from '../i18n/LanguageContext.jsx';
import { useInputSignals } from '../hooks/useInputSignals.js';
import MessageBubble from './MessageBubble.jsx';
import TypingIndicator from './TypingIndicator.jsx';
import { PasteIcon, SendIcon, ShieldIcon } from './icons.jsx';

export default function ChatWindow({ messages, thinking, error, locked, onSend }) {
  const { t } = useLang();
  const [draft, setDraft] = useState('');
  const [pasteFlash, setPasteFlash] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const lastQuestionRef = useRef(null);
  const { markQuestionShown, onKeyDown, onPaste, collect } = useInputSignals();

  const lastMessage = messages[messages.length - 1];

  useEffect(() => {
    if (lastMessage?.role !== 'detective') return;
    if (lastQuestionRef.current === lastMessage.id) return;

    lastQuestionRef.current = lastMessage.id;
    markQuestionShown();
    if (!locked) inputRef.current?.focus({ preventScroll: true });
  }, [lastMessage?.id, lastMessage?.role, locked, markQuestionShown]);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    list.scrollTo({ top: list.scrollHeight, behavior: 'smooth' });
  }, [messages.length, thinking, error]);

  useEffect(() => {
    if (!pasteFlash) return undefined;
    const timeout = setTimeout(() => setPasteFlash(false), 3200);
    return () => clearTimeout(timeout);
  }, [pasteFlash]);

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, 132)}px`;
  }, [draft]);

  const disabled = locked || thinking;

  function submitDraft() {
    const text = draft.trim();
    if (!text || disabled) return;
    onSend(text, collect(text));
    setDraft('');
    requestAnimationFrame(() => {
      if (inputRef.current) inputRef.current.style.height = 'auto';
    });
  }

  function handleSubmit(event) {
    event.preventDefault();
    submitDraft();
  }

  return (
    <div className="dc-chat">
      <div className="dc-messages" ref={listRef} role="log" aria-live="polite">
        {messages.map((message) => (
          <MessageBubble key={message.id} message={message} />
        ))}

        {thinking && <TypingIndicator />}

        {error && (
          <div className="dc-error" role="alert">
            <span className="dc-error-mark">!</span>
            <span>{t.chat.error}</span>
          </div>
        )}
      </div>

      {pasteFlash && (
        <div className="dc-paste-flash" role="status">
          <PasteIcon size={15} />
          <span>{t.chat.pasteWarning}</span>
        </div>
      )}

      {locked ? (
        <div className="dc-chat-closed">
          <ShieldIcon size={16} />
          <span>{t.chat.locked}</span>
        </div>
      ) : (
        <>
          <form className="dc-composer" onSubmit={handleSubmit}>
            <label className="dc-sr-only" htmlFor="dc-answer">
              {t.chat.placeholder}
            </label>
            <textarea
              id="dc-answer"
              ref={inputRef}
              className="dc-input"
              rows={1}
              value={draft}
              placeholder={thinking ? t.chat.thinking : t.chat.placeholder}
              maxLength={1000}
              disabled={disabled}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                onKeyDown(event);
                if (
                  event.key === 'Enter' &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault();
                  submitDraft();
                }
              }}
              onPaste={(event) => {
                onPaste(event);
                setPasteFlash(true);
              }}
            />
            <button
              type="submit"
              className="dc-btn dc-btn-send"
              disabled={disabled || !draft.trim()}
            >
              <span>{t.chat.send}</span>
              <SendIcon />
            </button>
          </form>

          <div className="dc-composer-meta">
            <span className="dc-signal-note">
              <ShieldIcon />
              {t.chat.signalNotice}
            </span>
            <span className="dc-shortcut">{t.chat.shortcut}</span>
          </div>
        </>
      )}
    </div>
  );
}
