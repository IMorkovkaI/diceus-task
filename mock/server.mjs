import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import jsonServer from 'json-server';
import { initialDatabase } from './data.mjs';
import { createHandler } from './http.mjs';

export function createLocalApi(path) {
  mkdirSync(dirname(path), { recursive: true });
  if (!existsSync(path)) writeFileSync(path, '{"sessions":{}}\n', { flag: 'wx' });
  const { db } = jsonServer.router(path);
  const store = {
    read(id) {
      return db.get('sessions').get(id).value() ?? initialDatabase;
    },
    update(id, change) {
      // Only expose the new lowdb state after the complete file has replaced the old one.
      const next = structuredClone(this.read(id));
      const result = change(next);
      const state = { sessions: { ...db.getState().sessions, [id]: next } };
      const temporaryPath = path + '.' + randomUUID() + '.tmp';
      try {
        writeFileSync(temporaryPath, JSON.stringify(state), { flag: 'wx' });
        renameSync(temporaryPath, path);
      } finally {
        if (existsSync(temporaryPath)) unlinkSync(temporaryPath);
      }
      db.setState(state);
      return result;
    },
  };
  const app = jsonServer.create();
  app.use('/api', createHandler(store));
  return app;
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const path = resolve(process.env.DICEUS_MOCK_DB || '.angular/mock-api/sessions.json');
  const port = Number(process.env.PORT ?? 3001);
  createLocalApi(path).listen(port, '127.0.0.1', () =>
    console.log('Mock API listening on http://127.0.0.1:' + port + '/api'),
  );
}
