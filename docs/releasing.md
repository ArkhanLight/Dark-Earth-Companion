# Publishing a Windows release

Only the maintainer needs these steps. The app itself uses the public GitHub release feed without authentication.

## One-time setup

Use Windows x64, stable Rust MSVC, WebView2, PowerShell 7.3 or later, Node.js with npm, Git and the GitHub CLI. Sign in to the GitHub CLI as a maintainer. The packaging script restores a pinned Tauri CLI from `tools/package-lock.json`. Node is only required for signing.

The release key stays outside the checkout. The default file is `%USERPROFILE%\.tauri\dark-earth-companion\updater.key.dpapi`. It is encrypted for the maintainer’s Windows account on the signing PC. Protect the account and keep a separate secure recovery plan before reinstalling Windows or moving computers. Copying that encrypted file alone to another Windows account is insufficient. Losing the private key prevents already-installed versions from accepting new signatures.

The corresponding public key is in `updater.pub` and `tauri.conf.json`. Keep it unchanged across releases. Never commit the private key, include it in a build artifact or send it to a build runner. GitHub Actions only runs the tests and build.

## Prepare and publish

1. Review the code and dependencies on the trusted signing PC. Use the same repository and a clean checkout. Set a higher stable version in `Cargo.toml`, refresh `Cargo.lock`, update `RELEASE.md` and commit. The app reads its version from Cargo.
2. Run `./tools/package.ps1` in PowerShell. Optionally set `DARK_EARTH_DIR` to include tests with the original game. Packaging runs the tests and a hidden WebView smoke check before signing the portable EXE. The script creates the manifest and checksum, then verifies the signed version and file with the public key.
3. Review the output. Test the packaged app, including tracking and the game folder. Tag the exact commit and push to the repository. Publish the three files together from that same checkout.

```powershell
$version = (cargo metadata --format-version 1 --no-deps --locked | ConvertFrom-Json).packages[0].version
$tag = "v$version"
git tag -a $tag -m "Dark Earth Companion $version"
git push --atomic origin HEAD:main "refs/tags/$tag"
gh release create $tag release/Dark-Earth-Companion.exe release/latest.json release/SHA256SUMS.txt --verify-tag --title "Dark Earth Companion $tag" --notes-file RELEASE.md
```

4. Check the latest release from a separate download. Compare SHA-256, verify `latest.json` targets the exact tag and run **Options → Check now**. The updater only accepts newer stable Windows x64 versions from this repository with a valid signature that covers the version number.

Do not overwrite a published release to repair a build. Publish a higher patch version instead.
