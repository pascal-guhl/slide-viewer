# Deployment

Plan for the way onto the server. An agent proposed it after a trial outside this repository, and I
approved it before the first commit. The last section says what changed after the review. The plan
is not updated after the merge.

## Goal

One command puts a commit of `main` online: API, web app and architecture site under one address
with HTTPS. GitHub gets no access to the server, and no key gets into this public repository. If a
new version does not start, the same command brings the last one back.

## Decisions

| Decision | Reason | Trade-off |
|---|---|---|
| One container serves the API, the web app and the architecture site. Caddy stands in front of it. | One address, so no CORS. API and pages always come from the same commit. | A change to the web app restarts the API as well. |
| An unknown address answers 404. Only `/slides/...` and `/architecture/...` lead to a start page, because the routers in the browser know more addresses there. | A wrong API address must not look like a success. | A new page of the web app outside `/slides/` needs a route in the API. |
| GitHub builds an image after every merge. It goes online by hand, with `npm run deploy`. | GitHub needs no access to the server. | A merge alone does not change the site. |
| The script takes only commits on `main`, with the `compose.yaml` and the Caddyfile of that commit. | Going back brings back the old configuration as well. | Nothing can be tried on the server before the merge. |
| While a new version starts, Caddy holds requests for up to ten seconds. | No request gets lost, and one container is enough. | If the app is really down, the error takes ten seconds to appear. |
| The S3 keys are files on the server that only the app container gets. | They are neither in the repository nor in the image nor at GitHub. A separate vault would need a key of its own, again as a file on the server. | A new key has to be put there by hand. |

## Tests

- Unit tests for the addresses: pages, files, the redirect, 404, and no pages without a site folder.
- A request that arrives while the API shuts down still gets its answer.
- Every pull request builds the image, starts it behind Caddy with invented keys and asks for
  `/healthz` and both start pages. Five deliberate mistakes made this step fail: an app that
  crashes, an image without pages, an unknown secret, a typo in the Caddyfile and a wrong port.
- `npm run deploy` against a stand-in for the server: first version, changed Caddyfile, way back,
  app that crashes, missing image, server out of reach, commit outside `main`.
- One request every 4 ms during eight version changes. At first 28 of 5482 failed, because Fastify
  refuses requests while it closes. After the fix in
  [0395225](https://github.com/pascal-guhl/slide-viewer/commit/0395225) none of 5068 did.

The real address and its certificate are not covered here. `npm run deploy` checks them at the end
of every run.

## Changed after the review

An agent review covered the code up to
[388a0c6](https://github.com/pascal-guhl/slide-viewer/commit/388a0c6), a second one the fixes. I
decided on each finding.

| Finding | Decision |
|---|---|
| If a new version did not start, the script did not say how to get back. | Fixed in [c0f0582](https://github.com/pascal-guhl/slide-viewer/commit/c0f0582) and [16ef37f](https://github.com/pascal-guhl/slide-viewer/commit/16ef37f). It prints the command for the last version that worked. |
| The script waited ten minutes for the image even with the server out of reach. | Fixed in [c0f0582](https://github.com/pascal-guhl/slide-viewer/commit/c0f0582). It checks the connection first. |
| A typo in the Caddyfile or an image that does not start would only have shown up on the server. | Fixed in [aaf63c5](https://github.com/pascal-guhl/slide-viewer/commit/aaf63c5) and [09df487](https://github.com/pascal-guhl/slide-viewer/commit/09df487). The pull request starts everything. |
| Agents could run the deploy script. A `.env` in a subfolder got into the build. Nothing said which files the server needs. Two strings were written twice. | Fixed in [784441b](https://github.com/pascal-guhl/slide-viewer/commit/784441b), one of the strings in [c0f0582](https://github.com/pascal-guhl/slide-viewer/commit/c0f0582). |
| The block for agents missed other spellings of the command, such as `npm run --silent deploy`, and did not cover `ssh`. | Fixed in [bd25c0c](https://github.com/pascal-guhl/slide-viewer/commit/bd25c0c), [3c48729](https://github.com/pascal-guhl/slide-viewer/commit/3c48729), [e857107](https://github.com/pascal-guhl/slide-viewer/commit/e857107) and [c920792](https://github.com/pascal-guhl/slide-viewer/commit/c920792). |
| If the start in the pull request failed, nothing showed why. If only the last step of the script failed, it advised going back although the new version was online. `compose.yaml` did not say who has to read the key files. | Fixed in [1a4978f](https://github.com/pascal-guhl/slide-viewer/commit/1a4978f), [089f55b](https://github.com/pascal-guhl/slide-viewer/commit/089f55b) and [3b779c5](https://github.com/pascal-guhl/slide-viewer/commit/3b779c5). |
| In a fork the pull request could not start its own image. | Fixed in [756a273](https://github.com/pascal-guhl/slide-viewer/commit/756a273). |
| `npm run deploy -- main` takes the local `main`, which can be old. | Not changed. The script shows which commit it takes, and without an argument it takes the newest. |
| A commit on `main` gets an image even if its checks fail. | Not changed. Checks have to pass before a merge, so this needs two pull requests that only break together. |
| A missing file under `/architecture/` gives the start page instead of 404. | Not changed. Only the LikeC4 router knows its addresses. |
| The key check does not know the key files of the server. | Not changed. It already looks for the same keys, which it reads from `.env`. |
