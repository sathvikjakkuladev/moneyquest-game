// A phone held upright is too narrow for the game: ask to turn it sideways. "Play upright anyway"
// hides this until the page is reloaded.
import { useState } from 'react';

export function RotatePrompt() {
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem('mq-upright') === '1';
    } catch {
      return false;
    }
  });
  if (dismissed) return null;
  const keep = () => {
    try {
      sessionStorage.setItem('mq-upright', '1');
    } catch {
      /* ignore */
    }
    setDismissed(true);
  };
  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-[#0d1330] p-6 text-center" role="dialog" aria-modal="true" aria-labelledby="rotate-title">
      <svg className="rotate-phone" width="110" height="110" viewBox="0 0 110 110" aria-hidden="true">
        <rect x="34" y="12" width="42" height="80" rx="8" fill="#1d2a5c" stroke="#7DF3FF" strokeWidth="5" />
        <circle cx="55" cy="82" r="4" fill="#7DF3FF" />
        <path d="M88 40 a30 30 0 0 1 0 34" fill="none" stroke="#ffd43b" strokeWidth="5" strokeLinecap="round" />
        <path d="M82 72 l6 4 l4 -7" fill="none" stroke="#ffd43b" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <h2 id="rotate-title" className="text-3xl font-bold">Turn your phone sideways</h2>
      <p className="text-xl">Make Bank plays best with your phone on its side. If it doesn’t turn, check that rotation lock is off.</p>
      <button className="btn btn-quiet" onClick={keep}>Play upright anyway</button>
    </div>
  );
}
