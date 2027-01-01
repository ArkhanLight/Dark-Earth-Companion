#!/usr/bin/env bash
# Package the native executable on the same host used for the UI check.
set -euo pipefail
name='Dark Earth Companion'
bin=dark-earth-companion
version=$(cargo metadata --locked --format-version 1 --no-deps | python3 -c 'import json,sys; print(next(p["version"] for p in json.load(sys.stdin)["packages"] if p["name"]=="dark-earth-companion"))')
target=release/beta
mkdir -p "$target"
out="$target/Dark-Earth-Companion-$version-$1"
source_bin="target/release/$bin"
case "$1" in
  macOS-*)
    app="release/$name.app"
    mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources" release/sun.iconset
    install -m755 "$source_bin" "$app/Contents/MacOS/$bin"
    for size in 16 32 128 256 512; do
      sips -z "$size" "$size" icons/sun.png --out "release/sun.iconset/icon_${size}x$size.png" >/dev/null
      sips -z "$((size*2))" "$((size*2))" icons/sun.png --out "release/sun.iconset/icon_${size}x$size@2x.png" >/dev/null
    done
    iconutil -c icns release/sun.iconset -o "$app/Contents/Resources/sun.icns"
    cat > "$app/Contents/Info.plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleName</key><string>$name</string>
<key>CFBundleDisplayName</key><string>$name</string>
<key>CFBundleExecutable</key><string>$bin</string>
<key>CFBundleIdentifier</key><string>io.github.arkhanlight.dark-earth-companion</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleIconFile</key><string>sun</string>
<key>CFBundleShortVersionString</key><string>${version%%-*}</string>
<key>CFBundleVersion</key><string>${GITHUB_RUN_NUMBER:-1}</string>
<key>LSMinimumSystemVersion</key><string>$MACOSX_DEPLOYMENT_TARGET</string>
<key>NSHighResolutionCapable</key><true/>
</dict></plist>
EOF
    plutil -lint "$app/Contents/Info.plist"
    codesign --force --sign - "$app"
    codesign --verify --strict --verbose "$app"
    "$app/Contents/MacOS/$bin" --check
    ditto -c -k --keepParent "$app" "$out.zip"
    ;;
  Linux-*)
    dir=release/linux
    mkdir -p "$dir/DEBIAN" "$dir/usr/bin" "$dir/usr/share/applications" "$dir/usr/share/icons/hicolor/64x64/apps"
    install -m755 "$source_bin" "$dir/usr/bin/$bin"
    install -m644 icons/sun.png "$dir/usr/share/icons/hicolor/64x64/apps/$bin.png"
    cat > "$dir/usr/share/applications/$bin.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=$name
Exec=$bin
Icon=$bin
Terminal=false
Categories=Game;Utility;
EOF
    deb_version=$(printf '%s' "$version" | sed 's/-/~/')
    cat > "$dir/DEBIAN/control" <<EOF
Package: $bin
Version: $deb_version
Architecture: $(dpkg --print-architecture)
Maintainer: ArkhanLight <ArkhanLight@users.noreply.github.com>
Depends: libwebkit2gtk-4.1-0, libgtk-3-0, gstreamer1.0-plugins-good, xdg-desktop-portal
Recommends: xdg-desktop-portal-gtk, xdg-utils
Description: Offline companion for the English PC version of Dark Earth
EOF
    dpkg-deb --root-owner-group --build "$dir" "$out.deb"
    dpkg-deb --info "$out.deb"
    dpkg-deb --extract "$out.deb" release/test-install
    timeout 80s dbus-run-session -- xvfb-run -a env WEBKIT_DISABLE_DMABUF_RENDERER=1 LIBGL_ALWAYS_SOFTWARE=1 "release/test-install/usr/bin/$bin" --check
    tar -czf "$out.tar.gz" -C "$dir/usr/bin" "$bin"
    ;;
  *) exit 2 ;;
esac
