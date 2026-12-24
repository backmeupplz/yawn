import { useEffect, useRef, useState } from 'react';
import { feedbackEmail, getFeedbackAbout } from '../lib/feedback';
import { t } from '../lib/i18n';

/**
 * Prominent "Send feedback…" button, matching the other Borodutch apps: opens
 * a pre-filled email to support@borodutch.com. If no mail app takes over, the
 * address and details are copied to the clipboard instead.
 */
export function FeedbackButton() {
  const [toast, setToast] = useState<string | null>(null);
  const timers = useRef<number[]>([]);

  useEffect(
    () => () => {
      for (const id of timers.current) window.clearTimeout(id);
    },
    [],
  );

  const showToast = (message: string) => {
    setToast(message);
    timers.current.push(window.setTimeout(() => setToast(null), 8000));
  };

  const copyFallback = async (text: string) => {
    let copied = true;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      copied = false;
    }
    showToast(t(copied ? 'feedback.copied' : 'feedback.not_copied'));
  };

  const send = () => {
    const mail = feedbackEmail(getFeedbackAbout());
    let leftThePage = document.visibilityState === 'hidden';
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') leftThePage = true;
    };
    document.addEventListener('visibilitychange', onVisibility, { once: true });

    const link = document.createElement('a');
    link.href = mail.url;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();

    timers.current.push(
      window.setTimeout(() => {
        document.removeEventListener('visibilitychange', onVisibility);
        if (!leftThePage) void copyFallback(mail.text);
      }, 1000),
    );
  };

  return (
    <>
      <button type="button" className="feedback-btn quiet" onClick={send}>
        {t('feedback.send')}
      </button>
      {toast && (
        <div className="feedback-toast" role="status">
          {toast}
        </div>
      )}
    </>
  );
}
