'use strict';

const localeRoutes = new Map([
  ['en-us', '/'], ['en-au', '/en-au/'], ['en-ca', '/en-ca/'], ['en-gb', '/en-gb/'],
  ['en-ie', '/en-ie/'], ['en-nz', '/en-nz/'], ['en-sg', '/en-sg/'],
]);

module.exports = function redirectLegacyMarket(request, response) {
  response.setHeader('Cache-Control', 'private, no-store');
  response.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD');
    response.statusCode = 405;
    return response.end();
  }
  const url = new URL(request.url, 'https://vyrecreative.vercel.app');
  const market = url.searchParams.get('market') || url.searchParams.get('lang') || '';
  const path = localeRoutes.get(market.toLowerCase()) || '/';
  // Old forms could place inquiry details in a query. Keep referrals and discard those fields.
  for (const key of ['market', 'lang', 'email', 'businessUrl', 'goal', 'website', 'startedAt']) {
    url.searchParams.delete(key);
  }
  response.setHeader('Location', path + url.search);
  response.statusCode = 308;
  response.end();
};
