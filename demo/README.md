# Fitness Centre product demo

The static public entry in `docs/demo/index.html` loads the Yuhonas atlas from GitHub at runtime. The compiled **actual Session tab** uses the original `src/views/Session/index.jsx`, hooks, exercise search, set editor, Logbuch and styles. The app's existing `downloadMirror('yuhonas')` is used directly, with images from the same pinned revision.

## Build
Use the existing Fitness checkout with the plan-dev neighbor and the fitness KB linked as described in the existing CI workflow. Install dependencies and build KB data as usual, then:

```sh
node --test demo/core.test.mjs
KB_DATA_SKIP_PLAN=1 pnpm run build:kb-data
node demo/build.mjs
python3 -m http.server 8080 --directory dist-product-pages
```

Open `http://localhost:8080/demo/`. The Session build is at `demo/session/index.html`. Use a standalone demo origin, never the existing Firebase application origin. The output folder is ignored. The Pages branch-source version serves the static atlas; the compiled Session requires the generated Pages artifact. No deploy settings are changed by this PR.

## Isolation
`vite.demo.config.mjs` reuses the established solo build graph, replaces only the local database transport with `demo/core.js`, forces the local DB barrel and supplies a dummy Firebase config; the page CSP allows network connections only to GitHub and the image CDN. No actual user account, backend, service worker registration or analytics; training writes only to an in-memory Map, with the original runtime-draft/local UI storage on the demo origin. Demo reset clears the demo runtime scope; the mirror remains cached for reuse. The demo should be used with synthetic training values only.

The atlas fallback uses the same pinned source and stable ID convention; the pin equality test prevents drift. The real Session uses the original application's mirror and source registry directly.

## Acceptance (pending actual browser/CI verification)
- Build opens the real Session, no blank page.
- Live mirror downloads 876 records for the current pin; search for Bench Press and select variant, open both source images and instructions.
- Load example from yesterday, change second set to 52.5 kg, save today; old 50 kg remains unchanged. Logbuch and reset work.
- No connections to Firebase, coach backend or analytics; browser network and CSP checked.
- Test mobile widths and keyboard; do not claim production parity for all unrelated features.
