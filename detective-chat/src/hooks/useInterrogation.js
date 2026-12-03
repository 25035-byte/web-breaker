import { useCallback, useEffect, useRef, useState } from 'react';
import { newSessionId, sendToDetective } from '../api/detectiveApi.js';

let messageSequence = 0;

const nextMessageId = () => `m-${Date.now()}-${++messageSequence}`;

const createOpening = () => [
  { id: nextMessageId(), role: 'detective', i18nKey: 'opening' },
];

export function useInterrogation({
  apiUrl,
  lang,
  minAnswers = 5,
  maxAnswers = 8,
  onVerdict,
  onQuit,
}) {
  const [sessionId, setSessionId] = useState(newSessionId);
  const [messages, setMessages] = useState(createOpening);
  const [answers, setAnswers] = useState(0);
  const [thinking, setThinking] = useState(false);
  const [verdict, setVerdict] = useState(null);
  const [error, setError] = useState(false);
  const abortRef = useRef(null);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const callDetective = useCallback(
    async (payload) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setThinking(true);
      setError(false);

      try {
        const response = await sendToDetective(apiUrl, payload, {
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (response.reply) {
          setMessages((current) => [
            ...current,
            { id: nextMessageId(), role: 'detective', text: response.reply },
          ]);
        }

        if (response.done && response.verdict) {
          const nextVerdict = {
            ...response.verdict,
            abandoned:
              response.verdict.abandoned ?? payload.type === 'quit',
          };
          setVerdict(nextVerdict);
          onVerdict?.(nextVerdict);
        }
      } catch (requestError) {
        if (requestError.name !== 'AbortError') setError(true);
      } finally {
        if (!controller.signal.aborted) setThinking(false);
      }
    },
    [apiUrl, onVerdict]
  );

  const sendAnswer = useCallback(
    (text, signals) => {
      const answer = text.trim();
      if (!answer || thinking || verdict || answers >= maxAnswers) return;

      const turn = answers + 1;
      setAnswers(turn);
      setMessages((current) => [
        ...current,
        {
          id: nextMessageId(),
          role: 'user',
          text: answer,
          signals,
        },
      ]);

      callDetective({
        sessionId,
        type: 'answer',
        lang,
        turn,
        message: answer,
        signals,
        minAnswers,
        maxAnswers,
        sentAt: new Date().toISOString(),
      });
    },
    [answers, callDetective, lang, maxAnswers, minAnswers, sessionId, thinking, verdict]
  );

  const quit = useCallback(() => {
    if (verdict) return;

    onQuit?.();
    callDetective({
      sessionId,
      type: 'quit',
      lang,
      turn: answers,
      message: '',
      signals: null,
      minAnswers,
      maxAnswers,
      sentAt: new Date().toISOString(),
    });
  }, [
    answers,
    callDetective,
    lang,
    maxAnswers,
    minAnswers,
    onQuit,
    sessionId,
    verdict,
  ]);

  const restart = useCallback(() => {
    abortRef.current?.abort();
    setSessionId(newSessionId());
    setMessages(createOpening());
    setAnswers(0);
    setThinking(false);
    setVerdict(null);
    setError(false);
  }, []);

  return {
    sessionId,
    messages,
    answers,
    thinking,
    verdict,
    error,
    sendAnswer,
    quit,
    restart,
  };
}
