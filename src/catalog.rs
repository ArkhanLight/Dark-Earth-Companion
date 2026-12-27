//! Build the lookup indexes and the directed story graph from the supplied edition.
use serde_json::{Value as V, json};
use std::collections::{BTreeMap, HashMap, VecDeque};
use std::path::PathBuf;

pub fn guide_data() -> V {
    let bytes = miniz_oxide::inflate::decompress_to_vec_zlib(include_bytes!(concat!(
        env!("OUT_DIR"),
        "/guide.z"
    )))
    .expect("Invalid embedded guide");
    let mut guide: V = serde_json::from_slice(&bytes).expect("Invalid guide JSON");
    guide["combat"] = serde_json::from_str(include_str!("../data/encounters.json")).unwrap();
    guide
}
const SUBJECTS: &str = include_str!("../data/subjects.txt");

struct Document {
    kind: &'static str,
    key: String,
    title: String,
    preview: String,
    name: String,
    terms: String,
}

fn normalize(input: &str) -> String {
    let mut s = String::new();
    for c in input.to_lowercase().chars() {
        if c == '\'' || c == '’' {
            continue;
        }
        if c.is_alphanumeric() {
            s.push(c)
        } else if !s.is_empty() && !s.ends_with(' ') {
            s.push(' ')
        }
    }
    s.trim_end().to_owned()
}

impl Document {
    fn new(
        kind: &'static str,
        key: impl ToString,
        title: &str,
        preview: &str,
        extra: &str,
    ) -> Self {
        let key = key.to_string();
        let name = normalize(title);
        let terms = normalize(&format!("{title} {key} {preview} {extra}"));
        let mut label = preview.chars().take(140).collect::<String>();
        if label.len() < preview.len() {
            label.push('…')
        }
        Self {
            kind,
            key,
            title: title.to_owned(),
            preview: label,
            name,
            terms,
        }
    }
    fn score(&self, q: &str, words: &[&str]) -> Option<u32> {
        if !words.iter().all(|w| self.terms.contains(w)) {
            return None;
        }
        let score = if q == self.name {
            120
        } else if self.name.starts_with(q) {
            90
        } else if self.name.contains(q) {
            75
        } else if words.iter().all(|w| self.name.contains(w)) {
            65
        } else if self.terms.contains(q) {
            45
        } else {
            20
        };
        Some(
            score
                + match self.kind {
                    "card" => 10,
                    "person" => 8,
                    "room" | "item" => 6,
                    _ => 0,
                },
        )
    }
}

pub struct Catalog {
    docs: Vec<Document>,
    // Each entry contains (neighbor number, index into the unmodified link table).
    graph: Vec<Vec<(usize, usize)>>,
    links: Vec<V>,
    pub manifest: String,
    pub audio: HashMap<String, PathBuf>,
    pub references: Vec<String>,
}

fn text(v: &V) -> &str {
    v.as_str().unwrap_or_default()
}
fn list(v: &V) -> &[V] {
    v.as_array().map(Vec::as_slice).unwrap_or_default()
}
fn ids(v: &str) -> Vec<usize> {
    v.split_whitespace()
        .map(|n| n.parse().expect("numeric subject id"))
        .collect()
}
impl Catalog {
    pub fn load(d: &V) -> Self {
        let cards = list(&d["cards"]);
        let links = list(&d["links"]).to_vec();
        let mut graph = vec![Vec::new(); cards.len() + 1];
        for (i, e) in links.iter().enumerate() {
            let a = e[0].as_u64().unwrap() as usize;
            let b = e[1].as_u64().unwrap() as usize;
            graph[a].push((b, i));
            graph[b].push((a, i));
        }
        let mut manifest = BTreeMap::new();
        let mut docs = Vec::new();
        for row in SUBJECTS
            .lines()
            .filter(|l| !l.is_empty() && !l.starts_with('#'))
        {
            let mut fields = row.split('|');
            let n: usize = fields.next().unwrap().parse().unwrap();
            let actors = ids(fields.next().unwrap());
            let items = ids(fields.next().unwrap());
            let card = &cards[n - 1];
            let mut keywords = vec![text(&d["nodes"][n.to_string()][0])];
            for &id in &actors {
                let name = text(&d["people"][id.to_string()]);
                assert!(!name.is_empty());
                keywords.push(name);
            }
            for &id in &items {
                let name = text(&d["obj"][id.to_string()]);
                assert!(!name.is_empty());
                keywords.push(name);
            }
            for option in list(&card[3]) {
                keywords.extend(list(option).iter().map(text))
            }
            for cue in list(&card[4]) {
                keywords.push(text(cue))
            }
            for profile in d["combat"].as_object().into_iter().flat_map(|m| m.values()) {
                let slot = text(&profile["slot"]);
                let scene = slot.split('.').next().unwrap_or_default();
                if scene == n.to_string() {
                    keywords.extend([
                        text(&profile["name"]),
                        text(&profile["note"]),
                        "hits attempts warnings",
                    ]);
                    for step in list(&profile["steps"]) {
                        keywords.extend([text(&step["title"]), text(&step["body"])]);
                        keywords.extend(list(&step["cues"]).iter().map(text));
                    }
                }
            }
            let rooms = list(&card[1])
                .iter()
                .map(|id| text(&d["places"][id.to_string()]))
                .collect::<Vec<_>>()
                .join(" · ");
            docs.push(Document::new(
                "card",
                n,
                text(&card[2]),
                &format!("{n:02}  /  {rooms}"),
                &keywords.join(" "),
            ));
            let edges = graph[n].iter().map(|e| e.1).collect::<Vec<_>>();
            assert!(
                manifest
                    .insert(n, json!({"actors":actors,"items":items,"edges":edges}))
                    .is_none()
            );
        }
        assert_eq!(manifest.len(), cards.len());
        for (key, kind) in [
            ("people", "person"),
            ("places", "room"),
            ("obj", "item"),
            ("gloss", "flag"),
        ] {
            for (id, v) in d[key].as_object().unwrap() {
                let caption = match kind {
                    "person" => format!("Character · Actor {id}"),
                    "room" => format!("Location · L{id:0>2}"),
                    "item" => format!("Item #{id}"),
                    _ => format!("Scene checks · {id}"),
                };
                docs.push(Document::new(kind, id, text(v), &caption, ""));
            }
        }
        let mut audio = HashMap::new();
        for (id, v) in d["dialogs"].as_object().unwrap() {
            let words = list(&v[0])
                .iter()
                .flat_map(|t| [text(&t[0]), text(&t[1])])
                .collect::<Vec<_>>()
                .join("  ");
            docs.push(Document::new(
                "line",
                id,
                id,
                if words.is_empty() {
                    "No English subtitle"
                } else {
                    &words
                },
                "",
            ));
            if let Some(w) = v[2].as_array() {
                let mut path = PathBuf::new();
                if w[0] == 1 {
                    path.push("Disk 2")
                }
                path.push("dialog");
                path.push(text(&w[1]));
                path.push(text(&w[2]));
                audio.insert(id.clone(), path);
            }
        }
        for (id, v) in d["cin"].as_object().unwrap() {
            docs.push(Document::new("film", id, id, text(&v[0]), "film"));
        }
        let references = d["refs"]
            .as_object()
            .unwrap()
            .values()
            .map(|v| text(&v[1]).to_owned())
            .collect();
        Self {
            docs,
            graph,
            links,
            manifest: serde_json::to_string(&manifest).unwrap(),
            audio,
            references,
        }
    }

    pub fn search(&self, query: &str, scope: &str) -> V {
        let q = normalize(query);
        let words = q.split_whitespace().collect::<Vec<_>>();
        let mut hits = Vec::new();
        for doc in &self.docs {
            if scope != "all" && scope != doc.kind {
                continue;
            }
            if let Some(score) = doc.score(&q, &words) {
                hits.push((score, doc))
            }
        }
        hits.sort_by_key(|(score, _)| std::cmp::Reverse(*score));
        let rows: Vec<_> = hits
            .iter()
            .take(80)
            .map(|(_, d)| json!([d.kind, d.key, d.title, d.preview]))
            .collect();
        json!({"total":hits.len(),"rows":rows})
    }

    /// One shortest chain per distinct approach to the target. Never traverse
    /// the target to reach one of its own prerequisites. All-links mode allows
    /// backwards walks and comparisons, but preserves every original direction.
    pub fn trace(&self, start: usize, end: usize, forward: bool) -> V {
        let n = self.graph.len();
        if start == 0 || end == 0 || start >= n || end >= n {
            return V::Null;
        }
        if start == end {
            return json!([]);
        }
        let mut queue = VecDeque::from([start]);
        let mut parents = vec![None; n];
        parents[start] = Some((start, 0));
        let mut approaches = Vec::new();
        while let Some(here) = queue.pop_front() {
            for &(next, idx) in &self.graph[here] {
                let edge = &self.links[idx];
                if forward && (edge[0] != here || edge[2] == "r") {
                    continue;
                }
                if next == end {
                    let mut path = vec![[here, idx, next]];
                    let mut node = here;
                    while node != start {
                        let (prev, index) = parents[node].expect("visited predecessor");
                        path.push([prev, index, node]);
                        node = prev
                    }
                    path.reverse();
                    approaches.push(path);
                } else if parents[next].is_none() {
                    parents[next] = Some((here, idx));
                    queue.push_back(next)
                }
            }
        }
        if approaches.is_empty() {
            V::Null
        } else {
            json!(approaches)
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn complete_graph_and_lookup() {
        let c = Catalog::load(&guide_data());
        assert_eq!(c.graph.len(), 98);
        assert_eq!(c.links.len(), 198);
        assert_eq!(c.graph.iter().map(Vec::len).sum::<usize>(), 396);
        assert_eq!(c.search("", "card")["total"], 97);
        assert_eq!(c.search("", "line")["total"], 5745);
        assert_eq!(c.search("L02D308", "all")["rows"][0][1], "L02D308");
        assert_eq!(c.search("zed", "person")["total"], 3);
        assert!(c.search("kalhi uniform", "card")["total"].as_u64().unwrap() > 0);
        assert!(c.audio.contains_key("L39D24"));
        assert!(
            c.search("kalhi attack warning", "card")["total"]
                .as_u64()
                .unwrap()
                > 0
        );
        assert!(
            c.search("danrys L15D76B", "card")["total"]
                .as_u64()
                .unwrap()
                > 0
        );
        for e in &c.links {
            let (a, b) = (
                e[0].as_u64().unwrap() as usize,
                e[1].as_u64().unwrap() as usize,
            );
            assert_eq!(list(&c.trace(a, b, false)[0]).len(), 1);
            assert_eq!(list(&c.trace(b, a, false)[0]).len(), 1);
        }
        let well = c.trace(43, 54, true);
        assert_eq!(list(&well[0]).len(), 2);
        for id in [15, 48, 51] {
            assert!(
                list(&well)
                    .iter()
                    .any(|path| list(path).last().unwrap()[0] == id)
            );
        }
        // Validate every hop for all start/end pairs, in both modes.
        for start in 1..98 {
            for end in 1..98 {
                for forward in [true, false] {
                    let paths = c.trace(start, end, forward);
                    let mut last_len = 0;
                    for path in list(&paths) {
                        assert!(list(path).len() >= last_len);
                        last_len = list(path).len();
                        let mut from = start;
                        for hop in list(path) {
                            let to = hop[2].as_u64().unwrap() as usize;
                            let edge = &c.links[hop[1].as_u64().unwrap() as usize];
                            assert_eq!(hop[0], from);
                            assert!(
                                (edge[0] == from && edge[1] == to)
                                    || (!forward && edge[0] == to && edge[1] == from)
                            );
                            if forward {
                                assert_ne!(edge[2], "r")
                            }
                            from = to
                        }
                        assert_eq!(from, end)
                    }
                }
            }
        }
        assert!(c.trace(0, 100, true).is_null());
        assert_eq!(c.trace(54, 54, true), json!([]));
    }
}
