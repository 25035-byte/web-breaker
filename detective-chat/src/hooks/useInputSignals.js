import { useCallback, useRef } from 'react';

const createSignals = () => ({
  questionShownAt: performance.now(),
  firstKeyAt: null,
  keystrokes: 0,
  corrections: 0,
  pasteCount: 0,
  pastedChars: 0,
});

export function useInputSignals() {
  const signalsRef = useRef(createSignals());

  const markQuestionShown = useCallback(() => {
    signalsRef.current = createSignals();
  }, []);

  const onKeyDown = useCallback((event) => {
    const current = signalsRef.current;
    if (current.firstKeyAt === null) current.firstKeyAt = performance.now();
    if (event.key === 'Backspace' || event.key === 'Delete') {
      current.corrections += 1;
    } else if (event.key.length === 1) {
      current.keystrokes += 1;
    }
  }, []);

  const onPaste = useCallback((event) => {
    const current = signalsRef.current;
    const pasted = event.clipboardData?.getData('text') ?? '';
    if (current.firstKeyAt === null) current.firstKeyAt = performance.now();
    current.pasteCount += 1;
    current.pastedChars += pasted.length;
  }, []);

  const getElapsedMs = useCallback(() => {
    return Math.max(0, Math.round(performance.now() - signalsRef.current.questionShownAt));
  }, []);

  const collect = useCallback((message) => {
    const now = performance.now();
    const current = signalsRef.current;
    return {
      responseTimeMs: Math.round(now - current.questionShownAt),
      timeToFirstKeyMs:
        current.firstKeyAt === null
          ? null
          : Math.round(current.firstKeyAt - current.questionShownAt),
      typingDurationMs:
        current.firstKeyAt === null ? 0 : Math.round(now - current.firstKeyAt),
      keystrokes: current.keystrokes,
      corrections: current.corrections,
      pasteDetected: current.pasteCount > 0,
      pasteCount: current.pasteCount,
      pastedChars: current.pastedChars,
      charCount: message.length,
    };
  }, []);

  return { markQuestionShown, onKeyDown, onPaste, getElapsedMs, collect };
}
