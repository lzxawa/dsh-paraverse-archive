# Release checklist

Release candidate: **`dsh-paraverse-archive@0.1.0`**, hosted repository path
`D:\DSH-Plugin\dsh-paraverse-archive`.

## Before tagging / publishing

1. Confirm the version in `package.json` and add a matching `CHANGELOG.md` entry.
2. Run from the package root:

   ```powershell
   npm run check
   npm test
   npm run test:schema
   npm pack --dry-run
   ```

   `test:schema` needs DSH 0.3.0-rc.5 (or a compatible install) and the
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

`npm view dsh-paraverse-archive version` returned `E404` on 2026-12-25, so the
unscoped name was available at that time. Do not publish until the owner of the
account/registry explicitly confirms. A prebuilt tarball and `SHA256SUMS.txt`
are written under `release/` during release preparation.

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
  0.3.0-rc.5's normalization path but are an upgrade-sensitive contract.
- The new no-tool preset `Paraverse ghostwriter` appears in the session preset
  selector; it is for internal use by this plugin.
- This is an entertainment plugin. Do not present unsealed results as facts.
