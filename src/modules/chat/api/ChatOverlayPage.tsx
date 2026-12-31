import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { connectScript } from '@/shared/api/overlay/connectScript';
import { type Language } from '@/shared/language';

import { chatOverlayTexts } from './chatOverlayTexts';

const { history_size: HISTORY_SIZE, test_message_seconds: TEST_MESSAGE_SECONDS } = APP_CONFIG.domain.limits.chat;

// The streamer can change all of it with the custom CSS of the source in OBS.
const styles = `
  body {
    margin: 0; overflow: hidden; background: transparent; font: 600 1.5rem/1.35 system-ui, sans-serif;
    font-size: clamp(1rem, 5vmin, 1.5rem);
  }
  /* The newest at the bottom. Those that do not fit go over the top edge. */
  ol { position: fixed; inset: auto 0 0; margin: 0; padding: 1rem; list-style: none; }
  .message {
    margin-top: 0.4em; color: #fff; overflow-wrap: anywhere; animation: enter 250ms both;
    /* Readable on any picture. */
    text-shadow: 0 0 3px #000, 0 0 3px #000, 0 0 8px #000, 0 2px 8px #000;
  }
  .message strong { margin-right: 0.4em; color: #facc15; }
  .block span { color: #fca5a5; }
  .moderator span { color: #86efac; }
  .removed, .removed strong { color: #a3a3a3; font-style: italic; }
  @keyframes enter { from { opacity: 0; translate: 0 0.5rem; } }
`;

// The HTML comes from OverlayMessage, which escapes what the users have written.
const createScript = (language: Language) => `
  const list = document.querySelector('ol');
  ${connectScript}

  function show({ html, isNew, isTest }) {
    const template = document.createElement('template');
    template.innerHTML = html;
    const message = template.content.firstElementChild;
    // It can come twice while the page is opening.
    document.getElementById(message.id)?.remove();
    const next = !isNew && [...list.children].find(({ dataset }) => dataset.sentAt > message.dataset.sentAt);
    list.insertBefore(message, next || null);
    if (list.children.length > ${HISTORY_SIZE}) list.firstElementChild.remove();
    if (isTest) setTimeout(() => message.remove(), ${TEST_MESSAGE_SECONDS * 1000});
  }

  connect({
    chat_message: show,
    chat_message_edited: ({ body, id }) => {
      const text = document.getElementById(id)?.querySelector('span');
      if (text) text.textContent = body;
    },
    // The text itself must not stay on the picture. A restored message comes again as a new element.
    chat_message_removed: ({ id }) => {
      const message = document.getElementById(id);
      if (!message) return;
      message.classList.add('removed');
      message.querySelector('span').textContent = '${chatOverlayTexts[language].removed}';
    },
    chat_block_lifted: ({ id }) => document.getElementById(id)?.remove(),
    chat_ended: () => list.replaceChildren(),
  });
`;

/** Opened by OBS as a browser source, over the picture of the stream. */
export function ChatOverlayPage({ language, nonce }: { language: Language; nonce?: string }) {
  return (
    <html lang={language}>
      <head>
        <meta charset="utf-8" />
        <title>{chatOverlayTexts[language].title}</title>
        <style dangerouslySetInnerHTML={{ __html: styles }} />
      </head>
      <body>
        <ol role="log" />
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: createScript(language) }} />
      </body>
    </html>
  );
}
