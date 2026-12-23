# API rules

- Only s3-client.ts knows the key: secret file first (S3_ACCESS_KEY_ID_FILE,
  S3_SECRET_ACCESS_KEY_FILE), then the environment variable without _FILE, otherwise stop at
  startup. An empty value counts as missing.
- Known slides and revisions only, coordinates inside the level only. Otherwise 404 or 400.
- Tiles: Cache-Control public, max-age=31536000, immutable. The revision is part of the URL.
- A missing tile is 204, not an error.
- Merge identical running requests. At most 64 requests to S3 at a time.
- Retry only 503 and network errors.
- No key, signature or signed URL in logs or responses.
