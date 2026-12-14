import { useState } from 'react';
import {
  bobaSponsorIconUrl,
  bobaSponsorUrl,
  buyMeACoffeeUrl,
  githubSponsorsUrl,
  projectUrl,
  shareText,
  shareTitle,
} from '../utils/projectLinks';

export function SupportSection() {
  const [message, setMessage] = useState('');
  const supportUrl = bobaSponsorUrl || buyMeACoffeeUrl || githubSponsorsUrl;

  function showMessage(nextMessage: string) {
    setMessage(nextMessage);
    window.setTimeout(() => setMessage(''), 2200);
  }

  async function handleShare() {
    if (navigator.share) {
      await navigator.share({ title: shareTitle, text: shareText, url: projectUrl });
      return;
    }

    await handleCopyLink();
  }

  async function handleCopyLink() {
    await navigator.clipboard.writeText(`${shareText}\n${projectUrl}`);
    showMessage('已複製連結');
  }

  return (
    <section className="support-section" aria-label="支持與分享">
      <h2>好用的話，分享給需要的人。</h2>
      <div className="support-actions">
        <button className="button quiet small" type="button" onClick={handleShare}>
          分享
        </button>
        <button className="button quiet small" type="button" onClick={handleCopyLink}>
          複製連結
        </button>
        {supportUrl ? (
          <a className="boba-button" href={supportUrl} rel="noreferrer" target="_blank">
            <img src={bobaSponsorIconUrl} alt="" aria-hidden="true" />
            <span>Give me a Boba</span>
            <span className="sr-only">（另開新分頁）</span>
          </a>
        ) : null}
        <span className="support-message" role="status" aria-live="polite">
          {message}
        </span>
      </div>
    </section>
  );
}
