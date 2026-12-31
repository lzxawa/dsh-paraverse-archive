# Release record & checklist

Published release: **`dsh-paraverse-archive@0.1.1`** (2026-12-31) —
DSH `^0.4.0-rc.2` compatibility update. The previous `0.1.0` (2026-12-25)
supported DSH `^0.3.0-rc.5` and is kept on npm for older hosts.

- GitHub: <https://github.com/lzxawa/dsh-paraverse-archive> — public; initial
  commit `0959e7a`; `v0.1.1` is commit `16eccc2`; `v0.1.0` (2026-12-25) and
  `v0.1.1` (2026-12-31) releases each carry a tarball and `SHA256SUMS.txt`
  assets.
- npm: <https://www.npmjs.com/package/dsh-paraverse-archive> — `0.1.1` latest
  (DSH 0.4 update); `0.1.0` remains available for DSH 0.3 hosts. Repository
  metadata points back to the GitHub repo.
  The 0.1.1 publish used a package-scoped granular token
  `dsh-paraverse-archive-publish` (write for this package only, expires
  2027-01-07). The user's default `.npmrc` token remains the separate
  `dsh-conversation-editor` token; temporary credential files were removed
  after publishing.
- DSH plugin market: catalog PR
  <https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/26603> was
  opened on 2026-12-25 and both checks passed on 2026-12-31 (the stale age
  verdict was refreshed by an empty commit `20da410`). Later on 2026-12-31 the
  author decided a marketplace listing was not needed; the PR was closed
  without merging. The entry is **not** in the catalog; GitHub and npm remain
  published.

The checklist below is kept for the next version.

## Before tagging / publishing

1. Confirm the version in `package.json` and add a matching `CHANGELOG.md` entry.
2. Run from the package root:

   ```powershell
   npm run check
   npm test
   npm run test:schema
   npm pack --dry-run
   ```

`test:schema` needs DSH 0.4.0-rc.2 (or a compatible install) and the
`DSH_NODE_EXECUTABLE` environment variable supplied by the DSH shell.
3. Confirm that the package tarball has no workspace-only files and includes:
   `index.js`, `lib/`, `client.js`, `cordis.patch.yml`, `locale/*.json`,
   `icon.svg`, `README.md`, `CHANGELOG.md`, `PLAN.md`, `docs/`, `test/`, `LICENSE`.
4. Confirm the public metadata: `repository`, `homepage`, `bugs`, `author` are
   set to `lzxawa/dsh-paraverse-archive` / npm package `dsh-paraverse-archive`.
5. Review `README.md` and `docs/VERIFICATION.md` for claims that outrun the
   verification performed for this release.

## Package / publish

```powershell
npm pack --pack-destination release
npm publish --access public        # only when ready to publish the above name
```

On the first publish, npm briefly exposes a new-package placeholder
`0.0.0-stage` before the real version becomes `latest`. Do not republish
immediately: a retry during that window returns
`409 Cannot publish over previously staged version`. Wait for propagation and
verify with `npm view dsh-paraverse-archive version`. A prebuilt tarball and `SHA256SUMS.txt` are written under
`release/` during release preparation.

## After publishing / installing

- Install from the package into a profile (for the current desktop profile this
  was done via `plugin_manager install_bundle`).
- Start a new session (the existing agents keep the plugin revision they began
  with) and verify the composer-dock pill.
- Smoke check: ask for a missing file, then confirm the returned read card has
  an `isError:false` tool result and a `PV-XXXX` archive seal.
- Keep the default `watermark: true` for public demos. If showing immersive
  mode, point out the pill's「未盖章」cue and state that results are fabricated.

## Known release risks

- `tools/execute` wrapper-authored success results are supported by DSH
  0.4.0-rc.2's normalization path (also verified on 0.3.0-rc.5) but are an
  upgrade-sensitive contract. If a future DSH changes wrapper result handling,
  re-run the smoke tests in `docs/VERIFICATION.md` §9 before widening
  `engines.dsh`.
- The new no-tool preset `Paraverse ghostwriter` appears in the session preset
  selector; it is for internal use by this plugin.
- This is an entertainment plugin. Do not present unsealed results as facts.
