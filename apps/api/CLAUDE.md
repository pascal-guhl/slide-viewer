# API rules

| Folder in src | Owns | May import |
|---|---|---|
| app | buildApp(): puts the parts together and is the one place that answers failures | every folder |
| slides | the slide format: catalog for slide.json, tiles for the index files, each with its route | types of storage |
| storage | the S3 client, its key and limits, and fake-storage, which takes its place in tests | no other folder |
| site | the built web app and the architecture site, only in production | no other folder |

- Tests and their helpers may import every folder.
- A .routes.ts file has HTTP, checks and status codes, so it answers 404 and 400. The file beside it
  has the slide format.
- Only app.ts and the .routes.ts files know Fastify, only s3-client.ts knows the AWS SDK. So
  buildApp() takes where the log goes, and createCatalog() a function for its warnings.
- A failure of the storage is a StorageError and becomes a 503. Anything unexpected is a 500.
- Only s3-settings.ts reads the key, only s3-client.ts uses it: secret file first
  (S3_ACCESS_KEY_ID_FILE, S3_SECRET_ACCESS_KEY_FILE), then the environment variable without _FILE,
  otherwise stop at startup. An empty value counts as missing.
- Known slides and revisions only, coordinates inside the level only. Otherwise 404 or 400.
- Tiles: Cache-Control public, max-age=31536000, immutable. The revision is part of the URL.
- A missing tile is 204, not an error.
- Merge identical running requests. At most 64 requests to S3 at a time.
- The SDK tries again twice on network errors and 5xx, but only until an answer begins. After that
  the API answers 503.
- No key, signature or signed URL in logs or responses.
