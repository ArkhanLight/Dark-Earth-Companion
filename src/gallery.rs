//! Decode local indexed images and rest-pose model geometry as requested.
use crate::install::{game_file, limited, resource};
use serde_json::Value;
use std::{
    collections::HashMap,
    path::{Path, PathBuf},
};

pub fn index(root: &Path, guide: &Value, rooms: &mut Value) -> HashMap<String, PathBuf> {
    let mut keys = HashMap::new();
    if let Some(file) = game_file(root, "objets/OBJETS.CIF") {
        keys.insert("OBJETS.gif".into(), file);
    }
    for (field, folder, prefix) in [("obj", "objets", "OB"), ("people", "persos", "P")] {
        for id in guide[field].as_object().unwrap().keys() {
            let name = format!("{prefix}{:02}", id.parse::<u32>().unwrap());
            if let Some(file) = game_file(root, format!("{folder}/{name}.OME")) {
                keys.insert(format!("{name}.mesh"), file.clone());
                keys.insert(format!("{name}.gif"), file);
            }
        }
    }
    for k in guide["faces"].as_object().unwrap().keys() {
        let n = k.parse::<u32>().unwrap();
        if let Some(file) = game_file(root, format!("datas/portrait/P{n:02}.CIF")) {
            keys.insert(format!("portrait{n:02}.gif"), file);
        }
    }
    rooms.as_object_mut().unwrap().retain(|_, views| {
        let list = views.as_array_mut().unwrap();
        list.retain(|v| {
            let id = v.as_str().unwrap();
            let Some(file) = resource(root, &format!("datas/l{}/IMAGES/{id}.CIF", &id[2..4]))
            else {
                return false;
            };
            keys.insert(format!("{id}.gif"), file);
            true
        });
        !list.is_empty()
    });
    keys
}
fn number(b: &[u8], p: usize) -> Option<usize> {
    Some(u32::from_le_bytes(b.get(p..p + 4)?.try_into().ok()?) as usize)
}
fn gif(b: &[u8]) -> Option<Vec<u8>> {
    let (w, h) = (number(b, 8)?, number(b, 12)?);
    if number(b, 0)? != 1 || !(1..=640).contains(&w) || !(1..=512).contains(&h) {
        return None;
    }
    let mut out = b"GIF89a".to_vec();
    let dims = [(w as u16).to_le_bytes(), (h as u16).to_le_bytes()].concat();
    out.extend(&dims);
    out.extend(b"\xf7\0\0");
    out.extend(b.get(16..784)?);
    out.extend(b"\x2c\0\0\0\0");
    out.extend(dims);
    out.extend(b"\0\x08");
    for r in b.get(784..)?.chunks(255) {
        out.push(r.len() as u8);
        out.extend(r)
    }
    out.extend(b"\0;");
    Some(out)
}
pub fn read(file: &Path, texture: bool) -> Option<Vec<u8>> {
    let b = limited(file, 16_000_000)?;
    if file.extension()?.eq_ignore_ascii_case("CIF") {
        return gif(&b);
    }
    let locate = |tag: &[u8]| b.windows(tag.len()).position(|v| v == tag);
    let mat = locate(b"3DITOR v1.3 MATR")?;
    let obj = locate(b"3DITOR v2.0 OBJC")?;
    let val = |p| number(&b, p);
    let signed = |p| val(p).map(|x| x as i32);
    let capacity = val(mat + 360)?;
    let mt = mat + 384 + val(mat + 364)? * 276;
    if texture {
        return gif(b.get(mt + capacity * 72..obj.checked_sub(8)?)?);
    }
    let shared = String::from_utf8_lossy(b.get(mat + 384..mat + 660)?)
        .split('\0')
        .next()?
        .to_ascii_lowercase()
        .ends_with("objets.gif");
    // OBJC uses first-child / next-sibling pointers. All rest rotations are identity.
    let count = val(obj + 16)?;
    if count > 4096 {
        return None;
    }
    let mut seen = vec![false; count];
    let mut todo = vec![(0i32, [0i32; 3])];
    let mut offsets = HashMap::new();
    while let Some((id, origin)) = todo.pop() {
        if id < 0 {
            continue;
        }
        if std::mem::replace(seen.get_mut(id as usize)?, true) {
            return None;
        }
        let p = obj + 48 + id as usize * 180;
        if val(p)? != 180 {
            return None;
        }
        let mut point = origin;
        for (i, c) in point.iter_mut().enumerate() {
            *c = c.checked_add(signed(p + 60 + i * 4)?)?
        }
        offsets.insert(val(p + 32)?, point);
        todo.push((signed(p + 132)?, origin));
        todo.push((signed(p + 124)?, point));
    }
    let mut vertices = Vec::new();
    let mut poly = vec![];
    let mut faces = 0usize;
    let atoms = b
        .windows(16)
        .enumerate()
        .filter(|(_, tag)| *tag == b"3DITOR v2.0 ATOM");
    for (k, (pos, _)) in atoms.enumerate() {
        let Some(origin) = offsets.get(&k) else {
            continue;
        };
        let (nv, nf) = (val(pos + 76)?, val(pos + 84)?);
        let base = vertices.len();
        faces += nf;
        if faces > 65535 || base + nv > 65535 {
            return None;
        }
        for v in 0..nv {
            let p = pos + 112 + v * 32;
            vertices.push([
                origin[2].checked_add(signed(p + 8)?)?,
                origin[0].checked_add(signed(p)?)?,
                origin[1].checked_add(signed(p + 4)?)?,
            ]);
        }
        for f in 0..nf {
            let p = pos + 112 + nv * 32 + f * 100;
            let n = val(p + 4)?;
            if !(3..=4).contains(&n) || val(p)? != 100 {
                return None;
            }
            let material = signed(p + 36)?;
            let (slot, u, v) = if material < 0 {
                (0, 0, 0)
            } else {
                if material as usize >= capacity {
                    return None;
                }
                let m = mt + 72 * material as usize + 48;
                (
                    if shared && val(m + 20)? == 0 { 1 } else { 2 },
                    signed(m)?,
                    signed(m + 4)?,
                )
            };
            poly.extend([n as u8, slot]);
            poly.extend((val(p + 92)? as u32 & 0x00ffffff).to_le_bytes());
            for j in 0..n {
                let idx = val(p + 8 + j * 4)?;
                if idx >= nv {
                    return None;
                }
                poly.extend(((base + idx) as u16).to_le_bytes());
                for (i, t) in [u, v].iter().enumerate() {
                    let uv = *t as f64 + signed(p + 60 + j * 8 + i * 4)? as f64 / 65536.;
                    poly.extend((uv as f32).to_le_bytes())
                }
            }
        }
    }
    let mut size = 0f64;
    let mut center = [0.; 3];
    for i in 0..3 {
        let min = vertices.iter().map(|v| v[i]).min()? as f64;
        let max = vertices.iter().map(|v| v[i]).max()? as f64;
        center[i] = (min + max) / 2.;
        size = size.max(max - min)
    }
    if size == 0. || faces == 0 {
        return None;
    }
    let mut out = (vertices.len() as u16).to_le_bytes().to_vec();
    out.extend((faces as u16).to_le_bytes());
    for v in vertices {
        for i in 0..3 {
            out.extend((((v[i] as f64 - center[i]) / size) as f32).to_le_bytes())
        }
    }
    out.extend(poly);
    Some(out)
}
