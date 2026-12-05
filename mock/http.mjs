import { randomUUID } from 'node:crypto';
import { ApiError, readApi, writeApi } from './api.mjs';

const sessionCookie = 'diceus_demo';
const sessionIdPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

function getSessionId(request, response, path, secure) {
  const entry = (request.headers.cookie ?? '')
    .split(';')
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(sessionCookie + '='));
  const existing = entry?.slice(sessionCookie.length + 1);
  const known = typeof existing === 'string' && sessionIdPattern.test(existing);
  if (!known && path !== 'session')
    throw new ApiError(401, 'Open the dashboard to start a demo session.');
  const id = known ? existing : randomUUID();
  if (path === 'session') {
    response.setHeader(
      'Set-Cookie',
      sessionCookie +
        '=' +
        id +
        '; Path=/api; HttpOnly; SameSite=Lax; Max-Age=2592000' +
        (secure ? '; Secure' : ''),
    );
  }
  return id;
}

const bodyLimit = 102400;

async function parseBody(request) {
  if (Number(request.headers['content-length']) > bodyLimit)
    throw new ApiError(413, 'The request exceeds 100 KiB.');
  let value = request.body;
  if (value === undefined) {
    const chunks = [];
    let length = 0;
    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
      length += Buffer.byteLength(chunk);
      if (length > bodyLimit) {
        request.resume();
        throw new ApiError(413, 'The request exceeds 100 KiB.');
      }
      chunks.push(Buffer.from(chunk));
    }
    value = Buffer.concat(chunks);
  }
  if (typeof value !== 'string' && !Buffer.isBuffer(value)) {
    if (Buffer.byteLength(JSON.stringify(value ?? null)) > bodyLimit)
      throw new ApiError(413, 'The request exceeds 100 KiB.');
    return value;
  }
  if (Buffer.byteLength(value) > bodyLimit) throw new ApiError(413, 'The request exceeds 100 KiB.');
  try {
    return JSON.parse(value.toString());
  } catch {
    throw new ApiError(400, 'Send valid JSON with the request.');
  }
}

export function createHandler(store, { secure = false } = {}) {
  return async function handle(request, response) {
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('Cache-Control', 'private, no-store');
    response.setHeader('Vary', 'Cookie, Authorization');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    try {
      const url = new URL(request.originalUrl ?? request.url, 'http://localhost');
      const resource = url.pathname.replace(/^\/api\/?/, '');
      const path = (resource === 'index' ? (url.searchParams.get('path') ?? '') : resource).replace(
        /^\/+|\/+$/g,
        '',
      );
      const method = request.method;
      const token = request.headers.authorization;
      if (
        token !== 'Bearer underwriter' &&
        token !== 'Bearer viewer' &&
        !(path === 'session' && method === 'GET' && !token)
      ) {
        throw new ApiError(401, 'Select a demo role to continue.');
      }
      if (!['GET', 'POST', 'PATCH'].includes(method)) {
        response.setHeader('Allow', 'GET, POST, PATCH');
        throw new ApiError(405, 'This request method is unavailable.');
      }
      if (method !== 'GET' && token !== 'Bearer underwriter')
        throw new ApiError(403, 'An underwriter role is required to make changes.');
      const sessionId = getSessionId(request, response, path, secure);
      let payload;
      if (method === 'GET') {
        payload = readApi(await store.read(sessionId), path, url.searchParams);
      } else {
        const body = await parseBody(request);
        payload = await store.update(sessionId, (database) =>
          writeApi(database, method, path, body),
        );
      }
      response.statusCode = method === 'POST' ? 201 : 200;
      response.end(JSON.stringify(payload));
    } catch (error) {
      response.statusCode = error instanceof ApiError ? error.status : 503;
      response.end(
        JSON.stringify({
          message:
            error instanceof ApiError
              ? error.message
              : 'Demo data is temporarily unavailable. Please try again.',
        }),
      );
      if (!(error instanceof ApiError)) console.error('Demo storage request failed:', error.name);
    }
  };
}
