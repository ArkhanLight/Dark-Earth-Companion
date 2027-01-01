use crate::{
    catalog::{Catalog, guide_data},
    film, gallery, install,
};
use serde_json::Value;
use std::{borrow::Cow, collections::HashMap, path::PathBuf};
use tauri::http::{Request, Response};

const FILM_INDEX: &str = include_str!("../data/films.json");
const CAMERAS: &str = include_str!("../data/cameras.json");

pub struct Library {
    media: HashMap<String, PathBuf>,
    films: Value,
    movies: film::Movies,
    cameras: Value,
    data: String,
    options: Value,
    pub catalog: Catalog,
    pub root: Option<PathBuf>,
    pub check: bool,
}
type Reply = Response<Cow<'static, [u8]>>;
fn reply(status: u16, mime: &'static str, data: Vec<u8>) -> Reply {
    Response::builder()
        .status(status)
        .header("Content-Type", mime)
        .header("Cache-Control", "no-store")
        .header("X-Content-Type-Options", "nosniff")
        .body(Cow::Owned(data))
        .unwrap()
}
fn json(v: Value) -> Reply {
    reply(
        200,
        "application/json; charset=utf-8",
        serde_json::to_vec(&v).unwrap(),
    )
}
fn missing() -> Reply {
    reply(404, "text/plain", b"Not available".to_vec())
}

fn wav(bytes: Vec<u8>, range: Option<&str>) -> Reply {
    stream(Cow::Owned(bytes), "audio/wav", range)
}

// Byte ranges let the WebView seek independently through local audio.
fn stream(bytes: Cow<'static, [u8]>, mime: &str, range: Option<&str>) -> Reply {
    let size = bytes.len();
    let mut res = Response::builder()
        .header("Content-Type", mime)
        .header("Accept-Ranges", "bytes");
    let Some(part) = range
        .and_then(|r| r.strip_prefix("bytes="))
        .and_then(|r| r.split_once('-'))
    else {
        return res.header("Content-Length", size).body(bytes).unwrap();
    };
    let (a, b) = match part {
        ("", count) => (size.saturating_sub(count.parse().unwrap_or(0)), size),
        (start, end) => (
            start.parse().unwrap_or(size),
            if end.is_empty() {
                size
            } else {
                end.parse::<usize>()
                    .unwrap_or(0)
                    .saturating_add(1)
                    .min(size)
            },
        ),
    };
    if a >= b {
        return res
            .status(416)
            .header("Content-Range", format!("bytes */{size}"))
            .body(Cow::Borrowed(&[][..]))
            .unwrap();
    }
    res = res
        .status(206)
        .header("Content-Range", format!("bytes {a}-{}/{size}", b - 1))
        .header("Content-Length", b - a);
    let part = match bytes {
        Cow::Borrowed(src) => Cow::Borrowed(&src[a..b]),
        Cow::Owned(src) => Cow::Owned(src[a..b].to_vec()),
    };
    res.body(part).unwrap()
}
impl Library {
    pub fn new(check: bool) -> Self {
        let (root, first, hint) = install::load(check);
        Self::from_folder(root, first, hint, check)
    }
    pub fn from_folder(root: Option<PathBuf>, first: bool, hint: String, check: bool) -> Self {
        let mut guide: Value = guide_data();
        guide["reactions"] = serde_json::from_str(include_str!("../data/reactions.json")).unwrap();
        let mut films: Value = serde_json::from_str(FILM_INDEX).unwrap();
        let mut cameras = serde_json::json!({});
        let mut media = HashMap::new();
        if let Some(dir) = &root {
            install::populate(dir, &mut guide, &mut films);
            cameras = serde_json::from_str(CAMERAS).unwrap();
            media = gallery::index(dir, &guide, &mut cameras);
        }
        let catalog = Catalog::load(&guide);
        let options = serde_json::json!({"first":first,"path":root.as_ref().map(|p|p.display().to_string()).unwrap_or_default(),"hint":hint,
            "models":media.keys().filter(|n|n.ends_with(".mesh")).count(),
            "films":films.as_object().unwrap().values().filter(|v|v["available"]==true).count(),
            "backgrounds":cameras.as_object().unwrap().values().filter_map(|v|v.as_array()).map(Vec::len).sum::<usize>(),
            "disc2":root.as_deref().is_some_and(install::second_disc),
            "voices":root.as_ref().is_some_and(|p|install::game_file(p,"dialog/L01/L01D03.WAV").is_some()),
            "platform":std::env::consts::OS,
            "version":env!("CARGO_PKG_VERSION")});
        if root.is_none() {
            for v in guide["dialogs"].as_object_mut().unwrap().values_mut() {
                v[2] = Value::Null;
                for line in v[0].as_array_mut().unwrap() {
                    line[1] = Value::from("Connect your game in Options to read this line.")
                }
            }
        }
        Self {
            media,
            films,
            movies: film::Movies::default(),
            cameras,
            options,
            catalog,
            root,
            check,
            data: guide.to_string().replace('<', "\\u003c"),
        }
    }
    pub fn html(&self) -> String {
        let (start, end) = include_str!("../ui/index.html")
            .split_once("<!--DATABASE-->")
            .unwrap();
        let voices = self.options["voices"] == true && self.options["disc2"] == true;
        let meshes: Vec<_> = self
            .media
            .keys()
            .filter_map(|s| s.strip_suffix(".mesh"))
            .collect();
        let keys = serde_json::to_string(&meshes).unwrap();
        let films = self.films.to_string().replace('<', "\\u003c");
        let options = self.options.to_string().replace('<', "\\u003c");
        format!(
            "{start}<script id=\"data\" type=\"application/json\">{}</script><script>const GRAPH={},CAMERAS={},MESHES={keys},FILMS={films},SELF_TEST={},HAS_AUDIO={voices},APP={options};</script>{end}",
            self.data, self.catalog.manifest, self.cameras, self.check
        )
    }
    pub fn serve(&self, req: &Request<Vec<u8>>) -> Reply {
        if req.method() != "GET" && req.method() != "HEAD" {
            return missing();
        }
        let path = req.uri().path();
        if path == "/" {
            return reply(200, "text/html; charset=utf-8", self.html().into_bytes());
        }
        if path == "/style.css" {
            return reply(
                200,
                "text/css; charset=utf-8",
                miniz_oxide::inflate::decompress_to_vec_zlib(include_bytes!(concat!(
                    env!("OUT_DIR"),
                    "/css.z"
                )))
                .expect("Invalid embedded CSS"),
            );
        }
        if path == "/desktop.js" {
            return reply(
                200,
                "text/javascript; charset=utf-8",
                miniz_oxide::inflate::decompress_to_vec_zlib(include_bytes!(concat!(
                    env!("OUT_DIR"),
                    "/js.z"
                )))
                .expect("Invalid embedded JS"),
            );
        }
        if let Some(name) = path.strip_prefix("/gallery/") {
            let Some(file) = self.media.get(name) else {
                return missing();
            };
            let image = name.ends_with(".gif");
            let Some(bytes) = gallery::read(file, image) else {
                return missing();
            };
            return reply(
                200,
                if image {
                    "image/gif"
                } else {
                    "application/octet-stream"
                },
                bytes,
            );
        }
        if let Some(file) = path.strip_prefix("/films/") {
            let Some((id, part)) = file.split_once('.') else {
                return missing();
            };
            let Some(root) = self.root.as_deref() else {
                return missing();
            };
            if self.films[id]["available"] != true {
                return missing();
            }
            let Some(bytes) = self.movies.get(root, id, part) else {
                return missing();
            };
            return match part {
                "wav" => wav(
                    bytes,
                    req.headers().get("range").and_then(|v| v.to_str().ok()),
                ),
                "bmp" => reply(200, "image/bmp", bytes),
                _ => reply(200, "application/octet-stream", bytes),
            };
        }
        if let Some(id) = path.strip_prefix("/audio/") {
            // Only indexed voice filenames can reach the filesystem.
            if let Some(file) = self.catalog.audio.get(id)
                && let Some(root) = &self.root
                && let Some(source) = install::game_file(root, file)
                    .or_else(|| install::game_file(root, file.strip_prefix("Disk 2").ok()?))
                && let Some(bytes) = install::limited(&source, 32_000_000)
            {
                return wav(
                    bytes,
                    req.headers().get("range").and_then(|v| v.to_str().ok()),
                );
            }
            return missing();
        }
        let params = url::form_urlencoded::parse(req.uri().query().unwrap_or("").as_bytes())
            .collect::<HashMap<_, _>>();
        let get = |key: &str| params.get(key).map(|p| p.as_ref()).unwrap_or("");
        match path {
            "/query" => json(self.catalog.search(get("q"), get("scope"))),
            "/trace" => json(self.catalog.trace(
                get("from").parse().unwrap_or(0),
                get("to").parse().unwrap_or(0),
                get("mode") == "forward",
            )),
            _ => missing(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;
    #[test]
    fn ranges() {
        assert_eq!(&*wav(vec![1, 2, 3], Some("bytes=1-2")).into_body(), &[2, 3]);
        assert_eq!(wav(vec![1], Some("bytes=2-")).status(), 416);
    }
    #[test]
    fn mixed_case_game_copy() {
        let tmp = tempfile::tempdir().unwrap();
        let root = tmp.path().join("Jeux – Dark Earth 1.1");
        for file in [
            "DATAS/DIALOGUE/US/nwdial01.txt",
            "DATAS/PORTRAIT/p01.cif",
            "DATAS/L01/images/fl01c0l0.cif",
            "ObjetS/objets.cif",
            "PERSOS/p01.ome",
            "DIALOG/l01/l01d03.wav",
            "DISK 2/DIALOG/l39/l39d24.wav",
            "DISK 2/SC/sc01.crh",
        ] {
            let path = root.join(file);
            fs::create_dir_all(path.parent().unwrap()).unwrap();
            fs::write(path, b"fixture").unwrap();
        }
        fs::write(
            root.join("DATAS/DIALOGUE/US/nwdial01.txt"),
            format!(
                "{}//Test\r\nL01D03\r\nMixed case dialogue XXX",
                "\r\n".repeat(16)
            ),
        )
        .unwrap();
        install::validate(&root).unwrap();
        assert!(install::game_file(&root, "../secrets").is_none());
        assert!(install::game_file(&root, &root).is_none());
        let app = Library::from_folder(Some(root), false, String::new(), true);
        assert!(app.data.contains("Mixed case dialogue"));
        assert_eq!(app.options["models"], 1);
        assert_eq!(app.options["backgrounds"], 1);
        assert_eq!(app.options["films"], 1);
        assert_eq!(app.options["disc2"], true);
        assert_eq!(app.options["voices"], true);
        for key in [
            "P01.mesh",
            "P01.gif",
            "portrait01.gif",
            "FL01C0L0.gif",
            "OBJETS.gif",
        ] {
            assert!(app.media[key].is_file(), "{key}");
        }
        for id in ["L01D03", "L39D24"] {
            let req = Request::get(format!("/audio/{id}")).body(vec![]).unwrap();
            assert_eq!(app.serve(&req).body().as_ref(), b"fixture");
        }
    }

    #[test]
    fn clean_build() {
        let app = Library::from_folder(None, true, String::new(), false);
        assert!(app.media.is_empty());
        assert_eq!(app.options["first"], true);
        assert!(app.html().contains("Connect your game"));
        assert!(!guide_data().to_string().contains("data:image/"));
        assert!(
            app.films
                .as_object()
                .unwrap()
                .values()
                .all(|v| v["lines"].as_array().unwrap().is_empty())
        );
        assert!(install::validate(std::path::Path::new(".")).is_err());
    }
    #[test]
    fn cutscenes() {
        let app = Library::new(true);
        if app.root.is_none() {
            return;
        }
        let get = |p: &str| app.serve(&Request::get(p).body(vec![]).unwrap());
        for (id, info) in app.films.as_object().unwrap() {
            let pic = get(&format!("/films/{id}.bmp"));
            assert!(pic.body().starts_with(b"BM"), "{id}");
            let audio = get(&format!("/films/{id}.wav"));
            assert!(audio.body().starts_with(b"RIFF"));
            let frames = (audio.body().len() - 44) / 5880;
            assert_eq!(
                frames,
                (info["ms"].as_u64().unwrap() as usize * 15 + 500) / 1000
            );
            let block = get(&format!("/films/{id}.{}", frames - 1));
            assert_eq!(block.body().len(), 320 * 200 * 4);
            for row in info["lines"].as_array().unwrap() {
                assert!(row[0].as_u64().unwrap() < row[1].as_u64().unwrap());
                assert!(row[1].as_u64().unwrap() <= info["ms"].as_u64().unwrap());
            }
        }
        assert_eq!(get("/films/SC17.wav").status(), 404);
    }
    #[test]
    fn visual_library() {
        let app = Library::new(true);
        let get = |path: &str| app.serve(&Request::get(path).body(vec![]).unwrap());
        if app.root.is_none() {
            return;
        }
        assert_eq!(get("/gallery/../guide.json").status(), 404);
        assert_eq!(get("/gallery/OB100.mesh").status(), 404);
        let rooms: HashMap<String, Vec<String>> = serde_json::from_str(CAMERAS).unwrap();
        assert_eq!(rooms.len(), 48);
        assert_eq!(rooms.values().flatten().count(), 407);
        for id in rooms.values().flatten() {
            assert!(app.media.contains_key(&format!("{id}.gif")));
        }
        let mut count = 0;
        for key in app.media.keys() {
            let response = get(&format!("/gallery/{key}"));
            if response.status() == 404
                && key.ends_with(".gif")
                && app.media.contains_key(&key.replace(".gif", ".mesh"))
            {
                continue;
            }
            assert_eq!(response.status(), 200);
            let block = response.body();
            if key.ends_with(".gif") {
                assert!(block.starts_with(b"GIF89a"));
                continue;
            }
            count += 1;
            let u16_at = |i| u16::from_le_bytes([block[i], block[i + 1]]) as usize;
            let verts = u16_at(0);
            let mut cursor = 4 + 12 * verts;
            for _ in 0..u16_at(2) {
                let n = block[cursor] as usize;
                assert!((3..=4).contains(&n));
                if block[cursor + 1] == 2 {
                    assert!(app.media.contains_key(&key.replace(".mesh", ".gif")))
                }
                cursor += 6;
                for _ in 0..n {
                    assert!(u16_at(cursor) < verts);
                    cursor += 10;
                }
            }
            assert_eq!(cursor, block.len());
        }
        assert_eq!(count, 190);
    }
    #[test]
    fn local_protocol() {
        let app = Library::new(true);
        let get = |path: &str| app.serve(&Request::get(path).body(vec![]).unwrap());
        assert_eq!(get("/audio/no-such-key").status(), 404);
        let q = get("/query?scope=card&q=Zed");
        assert_eq!(q.status(), 200);
        assert!(
            serde_json::from_slice::<Value>(q.body()).unwrap()["total"]
                .as_u64()
                .unwrap()
                > 0
        );
        if app.options["voices"] == true {
            let voice = get("/audio/L01D03");
            assert!(voice.body().starts_with(b"RIFF"))
        }
        if let Some(dir) = std::env::var_os("COMPANION_TEST_DUMP") {
            let dir = PathBuf::from(dir);
            fs::create_dir_all(&dir).unwrap();
            for uri in [
                "/",
                "/desktop.js",
                "/style.css",
                "/query?scope=all&q=kalhi",
                "/trace?from=43&to=54&mode=forward",
            ] {
                let file = match uri {
                    "/" => "index.html",
                    v if v.starts_with("/query") => "query",
                    v if v.starts_with("/trace") => "trace",
                    _ => &uri[1..],
                };
                fs::write(dir.join(file), get(uri).into_body()).unwrap()
            }
        }
    }
}
