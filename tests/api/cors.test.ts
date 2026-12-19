import { describe, expect, test } from 'bun:test';

import { createHttpApp } from '@/bootstrap/createHttpApp';
import { EnvProvider } from '@/config/runtime/EnvProvider';

import { appTest } from '../appTestContext';

const clientOrigin = EnvProvider.getInstance().get('CLIENT_ORIGIN');

function expectClientAllowed(response: Response) {
  expect(response.headers.get('access-control-allow-origin')).toBe(clientOrigin);
  expect(response.headers.get('access-control-allow-credentials')).toBe('true');
}

describe('HTTP CORS', () => {
  test('answers the preflight of a JSON request with credentials', async () => {
    const response = await createHttpApp(appTest().repositories, appTest().events).request('/api/v1/auth/login', {
      headers: {
        'access-control-request-headers': 'content-type',
        'access-control-request-method': 'POST',
        origin: clientOrigin
      },
      method: 'OPTIONS'
    });

    expect(response.status).toBe(204);
    expectClientAllowed(response);
    expect(response.headers.get('access-control-allow-headers')).toContain('content-type');
    expect(response.headers.get('access-control-allow-methods')).toContain('POST');
  });

  test('lets the client read error responses', async () => {
    const response = await createHttpApp(appTest().repositories, appTest().events).request('/api/v1/auth/me', {
      headers: { origin: clientOrigin }
    });

    expect(response.status).toBe(422);
    expectClientAllowed(response);
  });

  test('does not allow another origin', async () => {
    const response = await createHttpApp(appTest().repositories, appTest().events).request('/api/v1/auth/me', {
      headers: { origin: 'https://evil.example' }
    });

    expect(response.headers.get('access-control-allow-origin')).not.toBe('https://evil.example');
  });
});
