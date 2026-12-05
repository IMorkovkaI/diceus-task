import { BlobNotFoundError, BlobPreconditionFailedError, get, head, put } from '@vercel/blob';
import { createBlobStore } from '../mock/blob-store.mjs';
import { createHandler } from '../mock/http.mjs';

const store = createBlobStore({ get, head, put, BlobNotFoundError, BlobPreconditionFailedError });
export default createHandler(store, { secure: true });
