//! English PC 1.1 CRH playback. Decode delta frames directly from the selected discs.
//! The audio clock drives the canvas, with 1,470 samples per video frame.
use crate::install::{limited, resource};
use std::{
    path::Path,
    sync::{Arc, Mutex},
};

const W: usize = 320;
const H: usize = 200;
const PLANE: usize = W * H;
fn word(b: &[u8]) -> usize {
    u16::from_le_bytes(b[..2].try_into().unwrap()) as usize
}
fn size(b: &[u8]) -> usize {
    u32::from_le_bytes(b[..4].try_into().unwrap()) as usize
}
struct Bits<'a> {
    bytes: &'a [u8],
    at: usize,
    cache: u32,
    left: u32,
}
impl<'a> Bits<'a> {
    fn new(bytes: &'a [u8]) -> Self {
        Self {
            bytes,
            at: 0,
            cache: 0,
            left: 0,
        }
    }
    fn take(&mut self, n: u32) -> usize {
        while self.left < n {
            self.cache |= (*self.bytes.get(self.at).unwrap_or(&0) as u32) << self.left;
            self.left += 8;
            self.at += 1;
        }
        let v = self.cache & ((1 << n) - 1);
        self.cache >>= n;
        self.left -= n;
        v as usize
    }
    fn field(&mut self, n: u32) -> i32 {
        ((self.take(n) as u8).reverse_bits() >> (8 - n)) as i32
    }
}

fn unpack(block: &[u8], prev: &[u8], out: &mut [u8]) -> Option<()> {
    let mut bits = Bits::new(block);
    let mut i = 0;
    while i < PLANE {
        if bits.at >= block.len() + 4 {
            return None;
        }
        if bits.take(1) == 0 {
            let val = bits.take(5) as u8;
            let n = bits.take(8).min(PLANE - i);
            out[i..i + n].fill(val);
            i += n;
        } else {
            let earlier = bits.take(1) != 0;
            let offset = bits.take(16);
            let n = bits.take(8).min(PLANE - i);
            if earlier {
                out[i..i + n].copy_from_slice(prev.get(offset..offset + n)?);
            } else {
                // In-plane references can overlap a run being expanded.
                for j in 0..n {
                    out[i + j] = if offset < i { out[offset + j] } else { 0 };
                }
            }
            i += n;
        }
    }
    Some(())
}

#[inline]
fn expand(c: i32) -> u8 {
    let c = c.clamp(0, 31) as u8;
    (c << 3) | (c >> 2)
}

fn rgb(planes: &[u8], tiles: &[u8], buf: &mut [u8]) -> Option<()> {
    let mut bits = Bits::new(tiles);
    if (bits.field(8), bits.field(8)) != (20, 20) {
        return None;
    }
    for top in (0..H).step_by(20) {
        for left in (0..W).step_by(20) {
            let mode = bits.field(2);
            let s1 = bits.field(4) * 4;
            let s2 = bits.field(4) * 4;
            let o1 = bits.field(4) * 2 - 16;
            let o2 = bits.field(4) * 2 - 16;
            for y in top..top + 20 {
                for x in left..left + 20 {
                    let i = 2 * ((y / 2) * W + x) + (y & 1);
                    let a = planes[i] as i32;
                    let b = planes[i + PLANE] as i32;
                    let c = planes[i + 2 * PLANE] as i32;
                    let t1 = (c * s1 + o1 * 32) / 32;
                    let t2 = (c * s2 + o2 * 32) / 32;
                    let (r, g, b) = match mode {
                        0 => (a + t2, b + t1, c),
                        1 => (b + t1, c, a + t2),
                        2 => (c, a + t2, b + t1),
                        _ => (a, b, c),
                    };
                    let pos = 4 * (y * W + x);
                    buf[pos..pos + 4].copy_from_slice(&[expand(r), expand(g), expand(b), 255]);
                }
            }
        }
    }
    Some(())
}

fn sound(block: &[u8], out: &mut Vec<u8>) {
    // Two initial samples and 1469 stereo pairs per frame. Keep the seed so
    // audio stays aligned with all 15 frames of each second.
    let mut channels = [word(block) as i16 as i32, word(&block[2..]) as i16 as i32];
    out.extend_from_slice(&block[..4]);
    for (i, &byte) in block[4..].iter().enumerate() {
        let scale = if byte & 1 == 0 { 512 } else { 16 };
        let delta = ((byte as i8 >> 1) as i32) * scale;
        let sample = &mut channels[i & 1];
        *sample = (*sample + delta).clamp(-32768, 32767);
        out.extend_from_slice(&(*sample as i16).to_le_bytes());
    }
}

struct Clip {
    key: String,
    data: Vec<u8>,
    positions: Vec<usize>,
    frame: usize,
    prev: Vec<u8>,
    next: Vec<u8>,
}
impl Clip {
    fn open(root: &Path, key: &str) -> Option<Self> {
        let file = resource(root, &format!("sc/{key}.CRH"))?;
        let data = limited(&file, 90_000_000)?;
        if data.len() < 54
            || (
                word(&data),
                size(&data[2..]),
                word(&data[16..]),
                word(&data[52..]),
            ) != (1, 22050, 2, 15)
        {
            return None;
        }
        let n = word(&data[50..]);
        if !(1..=4500).contains(&n) {
            return None;
        }
        let mut positions = Vec::with_capacity(n);
        let mut pos = 54;
        for _ in 0..n {
            positions.push(pos);
            pos += 2942;
            let header = data.get(pos..pos + 16)?;
            pos += 16;
            for k in 1..=3 {
                pos += size(&header[k * 4..])
            }
            if size(data.get(pos..pos + 4)?) != 362 {
                return None;
            }
            pos += 366;
        }
        if pos != data.len() {
            return None;
        }
        Some(Self {
            key: key.into(),
            data,
            positions,
            frame: 0,
            prev: vec![0; PLANE * 3],
            next: vec![0; PLANE * 3],
        })
    }
    fn audio(&self) -> Vec<u8> {
        let len = self.positions.len() as u32 * 5880;
        let mut buf = b"RIFF".to_vec();
        buf.extend((len + 36).to_le_bytes());
        buf.extend(b"WAVEfmt \x10\0\0\0\x01\0\x02\0");
        buf.extend(22050u32.to_le_bytes());
        buf.extend(88200u32.to_le_bytes());
        buf.extend(b"\x04\0\x10\0data");
        buf.extend(len.to_le_bytes());
        for &p in &self.positions {
            sound(&self.data[p..p + 2942], &mut buf)
        }
        buf
    }
    fn frames(&mut self, first: usize, count: usize) -> Option<Vec<u8>> {
        if first >= self.positions.len() {
            return None;
        }
        if first < self.frame {
            self.frame = 0;
            self.prev.fill(0)
        }
        let end = (first + count).min(self.positions.len());
        let mut out = vec![0; (end - first) * PLANE * 4];
        while self.frame < end {
            let mut pos = self.positions[self.frame] + 2942;
            let head = &self.data[pos..pos + 16];
            pos += 16;
            for i in 0..3 {
                let len = size(&head[4 + i * 4..]);
                let plane = i * PLANE..(i + 1) * PLANE;
                unpack(
                    &self.data[pos..pos + len],
                    &self.prev[plane.clone()],
                    &mut self.next[plane],
                )?;
                pos += len;
            }
            if self.frame >= first {
                rgb(
                    &self.next,
                    &self.data[pos + 4..pos + 366],
                    &mut out[(self.frame - first) * 4 * PLANE..],
                )?;
            }
            self.frame += 1;
            std::mem::swap(&mut self.prev, &mut self.next);
        }
        Some(out)
    }
    fn poster(&mut self) -> Option<Vec<u8>> {
        let first = if self.key == "SC02" {
            13
        } else {
            self.positions.len() / 4
        };
        let pixels = self.frames(first, 1)?;
        let mut bmp = b"BM".to_vec();
        for n in [
            (54 + PLANE * 3) as i32,
            0,
            54,
            40,
            W as i32,
            -(H as i32),
            0x180001,
            0,
            0,
            0,
            0,
            0,
            0,
        ] {
            bmp.extend(n.to_le_bytes())
        }
        for p in pixels.chunks_exact(4) {
            bmp.extend([p[2], p[1], p[0]])
        }
        Some(bmp)
    }
}
#[derive(Default)]
pub struct Movies {
    current: Mutex<Option<Clip>>,
    posters: Mutex<std::collections::HashMap<String, Arc<Vec<u8>>>>,
}
impl Movies {
    pub fn get(&self, root: &Path, key: &str, part: &str) -> Option<Vec<u8>> {
        // Serialize thumbnail work separately so scrolling the gallery never
        // displaces the playing film or starts a decoder per visible tile.
        if part == "bmp" {
            let mut cache = self.posters.lock().ok()?;
            if !cache.contains_key(key) {
                cache.insert(key.to_owned(), Arc::new(Clip::open(root, key)?.poster()?));
            }
            return Some(cache.get(key)?.as_ref().clone());
        }
        let mut guard = self.current.lock().ok()?;
        if guard.as_ref().is_none_or(|m| m.key != key) {
            *guard = Some(Clip::open(root, key)?)
        }
        let clip = guard.as_mut()?;
        if part == "wav" {
            return Some(clip.audio());
        }
        clip.frames(part.parse().ok()?, 8)
    }
}
