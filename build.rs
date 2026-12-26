use std::{fs, path::PathBuf};
fn main() {
    println!("cargo:rerun-if-changed=build.rs");
    let dir = PathBuf::from(std::env::var_os("OUT_DIR").unwrap());
    // Golden solar insignia for the EXE, title bar and task switcher.
    let mut rgba = Vec::new();
    for y in 0..64 {
        for x in 0..64 {
            let mut sum = [0_u32; 4];
            for j in 0..16 {
                let u = x as f64 - 32. + (j % 4) as f64 / 4.;
                let v = y as f64 - 32. + (j / 4) as f64 / 4.;
                let r = u.hypot(v);
                let spokes = (16. * u.atan2(v)).cos();
                let px = if r > 31.8 {
                    [0, 0, 0, 0]
                } else if (r - 27.).abs() < 1.
                    || (r - 13.5).abs() < 1.3
                    || r < 8.5
                    || (r > 15.5 && r < 24. && spokes > (r - 16.) * 0.145 - 0.18)
                {
                    [247, 204, 131, 255]
                } else {
                    [14, 48, 53, 255]
                };
                for k in 0..4 {
                    sum[k] += px[k]
                }
            }
            rgba.extend(sum.map(|a| (a / 16) as u8))
        }
    }
    fs::write(dir.join("sun.rgba"), &rgba).unwrap();
    let mut ico = vec![0, 0, 1, 0, 1, 0, 64, 64, 0, 0, 1, 0, 32, 0];
    for n in [
        40_u32 + 64 * 64 * 4 + 512,
        22,
        40,
        64,
        128,
        0x00200001,
        0,
        64 * 64 * 4,
        0,
        0,
        0,
        0,
    ] {
        ico.extend(n.to_le_bytes())
    }
    for row in rgba.chunks_exact(64 * 4).rev() {
        for p in row.chunks_exact(4) {
            ico.extend([p[2], p[1], p[0], p[3]])
        }
    }
    ico.extend([0u8; 512]);
    let path = dir.join("sun.ico");
    fs::write(&path, ico).unwrap();
    if cfg!(windows) {
        winresource::WindowsResource::new()
            .set_icon(path.to_str().unwrap())
            .set("ProductName", "Dark Earth Companion")
            .set("FileDescription", "Dark Earth Companion")
            .compile()
            .unwrap()
    }
}
