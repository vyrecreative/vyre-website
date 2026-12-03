'use strict';

// Older clients may still call this route. Never inspect request headers or body.
module.exports = function retiredContactEndpoint(_request, response) {
  response.statusCode = 410;
  response.setHeader('Cache-Control', 'no-store, max-age=0');
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('X-Robots-Tag', 'noindex');
  response.end('{"error":"This contact endpoint has retired. Open the website to prepare an email draft."}');
};
