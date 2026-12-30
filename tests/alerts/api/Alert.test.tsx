import { expect, it } from 'bun:test';

import { Alert } from '@/modules/alerts/api/Alert';

it.each([
  ['{nick} obserwuje kanał', '<strong>ada</strong> obserwuje kanał'],
  ['Witaj, {nick}! Cześć, {nick}!', 'Witaj, <strong>ada</strong>! Cześć, <strong>ada</strong>!'],
  ['Mamy to', 'Mamy to'],
  ['<script>alert(1)</script>', '&lt;script&gt;alert(1)&lt;/script&gt;']
])('shows %s', (message, html) => {
  expect(String(<Alert message={message} nick="ada" />)).toBe(`<div class="alert"><p>${html}</p></div>`);
});
