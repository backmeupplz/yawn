import { useEffect, useRef, useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { feedbackEmail, getFeedbackAbout } from '../lib/feedback';
import { copyText } from '../lib/native';

/**
 * Prominent "Send feedback…" button, matching the other Borodutch apps: opens
 * a pre-filled email to support@borodutch.com. If no mail app takes over, the
 * address and details are copied to the clipboard instead.
 */
export function FeedbackButton({ className = '', label = 'Send feedback…' }: { className?: string; label?: string }) {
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
    const copied = await copyText(text);
    showToast(
      copied
        ? 'No mail app opened, so the address and details were copied. Paste them into an email.'
        : 'No mail app opened. Write to support@borodutch.com with your feedback.',
    );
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
      <button type="button" className={`btn btn--ghost feedback-btn ${className}`.trim()} onClick={send}>
        <MessageSquare size={15} aria-hidden="true" />
        {label}
      </button>
      {toast && (
        <div className="feedback-toast" role="status">
          {toast}
        </div>
      )}
    </>
  );
}
