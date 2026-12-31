import { NONCE, secureHeaders } from 'hono/secure-headers';

import { EnvProvider } from '@/config/runtime/EnvProvider';

/** For a page that OBS puts over the picture of a stream. It runs only its own script. */
export function overlayHeaders() {
  return secureHeaders({
    contentSecurityPolicy: {
      baseUri: ["'none'"],
      // The studio shows the page as a preview.
      frameAncestors: [EnvProvider.getInstance().get('CLIENT_ORIGIN')],
      objectSrc: ["'none'"],
      scriptSrc: [NONCE]
    },
    xFrameOptions: false
  });
}
