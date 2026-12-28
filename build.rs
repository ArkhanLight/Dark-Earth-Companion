const CSS: &str = concat!(
    include_str!("ui/base.css"),
    "\n",
    include_str!("ui/brain.css"),
    "\n",
    include_str!("ui/deep.css"),
    "\n",
    include_str!("ui/more.css"),
    "\n",
    include_str!("ui/paths.css"),
    "\n",
    include_str!("ui/desktop.css"),
    "\n",
    include_str!("ui/gallery.css"),
    "\n",
    include_str!("ui/films.css"),
    "\n",
    include_str!("ui/settings.css"),
    "\n",
    include_str!("ui/playthrough.css"),
    "\n",
    include_str!("ui/inventory.css"),
    "\n",
    include_str!("ui/teleport.css"),
    "\n",
    include_str!("ui/encounters.css"),
    "\n",
    include_str!("ui/theme.css")
);
const JS: &str = concat!(
    include_str!("ui/app.js"),
    "\n",
    include_str!("ui/brain.js"),
    "\n",
    include_str!("ui/deep.js"),
    "\n",
    include_str!("ui/more.js"),
    "\n",
    include_str!("ui/gallery.js"),
    "\n",
    include_str!("ui/films.js"),
    "\n",
    include_str!("ui/paths.js"),
    "\n",
    include_str!("ui/settings.js"),
    "\n",
    include_str!("ui/updates.js"),
    "\n",
    include_str!("ui/play-rules.js"),
    "\n",
    include_str!("ui/encounters.js"),
    "\n",
    include_str!("ui/playthrough.js"),
    "\n",
    include_str!("ui/inventory.js"),
    "\n",
    include_str!("ui/teleport.js"),
    "\n",
    include_str!("ui/desktop.js")
);
use std::{fs, path::PathBuf};
fn main() {
    println!("cargo:rerun-if-changed=build.rs");
    let dir = PathBuf::from(std::env::var_os("OUT_DIR").unwrap());
    println!("cargo:rerun-if-changed=data/guide.json");
    println!("cargo:rerun-if-changed=ui");
    for (name, bytes) in [
        ("guide.z", include_bytes!("data/guide.json").as_slice()),
        ("css.z", CSS.as_bytes()),
        ("js.z", JS.as_bytes()),
    ] {
        let packed = miniz_oxide::deflate::compress_to_vec_zlib(bytes, 9);
        assert_eq!(
            miniz_oxide::inflate::decompress_to_vec_zlib(&packed).unwrap(),
            bytes
        );
        fs::write(dir.join(name), packed).unwrap();
    }

    println!("cargo:rerun-if-changed=icons/sun.ico");
    tauri_build::build();
}
