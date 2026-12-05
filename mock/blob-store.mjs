import { ApiError } from './api.mjs';
import { initialDatabase } from './data.mjs';

export function createBlobStore({ get, head, put, BlobNotFoundError, BlobPreconditionFailedError }) {
  const pathname = (id) => 'diceus-demo/v1/sessions/' + id + '.json';
  async function contents(path) {
    const result = await get(path, { access: 'private', useCache: false });
    return result ? new Response(result.stream).json() : null;
  }
  async function storageVersion(path) {
    try {
      const { etag } = await head(path);
      if (!etag) throw new Error('Blob storage returned an empty version.');
      return etag;
    } catch (error) {
      if (error instanceof BlobNotFoundError) return null;
      throw error;
    }
  }

  return {
    async read(id) {
      return (await contents(pathname(id))) ?? initialDatabase;
    },
    async update(id, change) {
      const path = pathname(id);
      for (let attempt = 0; attempt < 5; attempt++) {
        // Read storage metadata before the body. A concurrent change will fail the
        // conditional write, even if the body read already sees the new version.
        const etag = await storageVersion(path);
        const database = etag === null ? initialDatabase : await contents(path);
        if (database === null) continue;
        const next = structuredClone(database);
        const result = change(next);
        try {
          // A first write may only create. Every subsequent write requires the version we just read.
          await put(path, JSON.stringify(next), {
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
