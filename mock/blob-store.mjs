import { ApiError } from './api.mjs';
import { initialDatabase } from './data.mjs';

export function createBlobStore({ get, put, BlobPreconditionFailedError }) {
  const pathname = (id) => 'diceus-demo/v1/sessions/' + id + '.json';
  async function snapshot(id) {
    const result = await get(pathname(id), { access: 'private', useCache: false });
    if (!result) return { database: initialDatabase };
    const database = await new Response(result.stream).json();
    return { database, etag: result.blob.etag };
  }

  return {
    async read(id) {
      const { database } = await snapshot(id);
      return database;
    },
    async update(id, change) {
      for (let attempt = 0; attempt < 5; attempt++) {
        const { database, etag } = await snapshot(id);
        const next = structuredClone(database);
        const result = change(next);
        try {
          // A first write may only create. Every subsequent write requires the version we just read.
          await put(pathname(id), JSON.stringify(next), {
            access: 'private',
            contentType: 'application/json',
            addRandomSuffix: false,
            allowOverwrite: Boolean(etag),
            ...(etag ? { ifMatch: etag } : {}),
          });
          return result;
        } catch (error) {
          const createRace =
            !etag && /already exists|already been uploaded|allowOverwrite/i.test(error.message);
          if (!(error instanceof BlobPreconditionFailedError) && !createRace) throw error;
        }
      }
      throw new ApiError(409, 'Another edit is still in progress. Please retry your change.');
    },
  };
}
