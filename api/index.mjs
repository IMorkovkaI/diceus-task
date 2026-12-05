import { BlobPreconditionFailedError, get, put } from '@vercel/blob';
import { createBlobStore } from '../mock/blob-store.mjs';
import { createHandler } from '../mock/http.mjs';

const store = createBlobStore({ get, put, BlobPreconditionFailedError });
export default createHandler(store, { secure: true });
