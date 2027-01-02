# API rules

- Three layers, each uses only the next: routes (HTTP, checks, status codes), catalog and page
  indexes (slide format), s3-client.ts (S3). buildApp() puts them together, takes the S3 client as a
  parameter and answers 503 if the storage fails. Tests connect it to fake-storage.ts.
- Only s3-settings.ts reads the key, only s3-client.ts uses it: secret file first
  (S3_ACCESS_KEY_ID_FILE, S3_SECRET_ACCESS_KEY_FILE), then the environment variable without _FILE, otherwise stop at
  startup. An empty value counts as missing.
- Known slides and revisions only, coordinates inside the level only. Otherwise 404 or 400.
- Tiles: Cache-Control public, max-age=31536000, immutable. The revision is part of the URL.
- A missing tile is 204, not an error.
- Merge identical running requests. At most 64 requests to S3 at a time.
- The SDK tries again twice on network errors and 5xx, but only until an answer begins. After that
  the API answers 503.
- No key, signature or signed URL in logs or responses.
