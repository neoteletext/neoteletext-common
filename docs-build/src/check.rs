//! The documentation's checks against the code (DEC-8012 item 5): every
//! member the declarations offer has a reference entry, every `nt.` name
//! the Markdown uses is declared, and every internal link and `#DOC-n`
//! anchor of the pages resolves. Each finding has a key, the line a list of
//! known findings keeps, so that the gate fails on a new one and on a known
//! one that is gone.

use std::collections::{BTreeMap, BTreeSet};
use std::path::Path;

use crate::dts::{Declarations, MemberKind, Scope};
use crate::json::Value;
use crate::markdown::{PROTOCOL, has_extension, is_external, resolve, split_fragment};
use crate::reference::{AREAS, SETTINGS_PAGE, required_anchors};

/// One way the documentation and the code disagree.
#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord)]
pub struct Finding {
    /// What kind: `entry`, `name`, `link` or `script`.
    pub kind: &'static str,
    /// The file it is in: a source for a name or a link, a page for an entry.
    pub file: String,
    /// What it concerns: the anchor, the name or the link.
    pub detail: String,
    /// The line of the file, from 1, where it is first seen; 0 if none.
    pub line: usize,
    /// What is wrong, for a reader.
    pub message: String,
}

impl Finding {
    /// The line a list of known findings keeps for it.
    #[must_use]
    pub fn key(&self) -> String {
        format!("{}\t{}\t{}", self.kind, self.file, self.detail)
    }
}

/// One page of the set, as written.
pub struct Page {
    /// Its path from the output's root.
    pub path: String,
    /// The file it was made from.
    pub source: String,
    /// Its HTML.
    pub html: String,
}

/// The values of every `attribute="..."` in `html`, unescaped.
#[must_use]
pub fn attribute_values(html: &str, attribute: &str) -> Vec<String> {
    let marker = format!(" {attribute}=\"");
    let mut out = Vec::new();
    let mut rest = html;
    while let Some(start) = rest.find(&marker) {
        rest = rest.get(start + marker.len()..).unwrap_or_default();
        let end = rest.find('"').unwrap_or(rest.len());
        out.push(unescape(rest.get(..end).unwrap_or_default()));
        rest = rest.get(end..).unwrap_or_default();
    }
    out
}

/// HTML's escapes undone, for the few a writer here makes.
fn unescape(text: &str) -> String {
    text.replace("&quot;", "\"").replace("&#39;", "'").replace("&lt;", "<").replace("&gt;", ">").replace("&amp;", "&")
}

/// A link's percent-escapes undone, as a browser does before it looks for
/// the fragment.
#[must_use]
pub fn percent_decoded(text: &str) -> String {
    let bytes = text.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut at = 0;
    while let Some(&byte) = bytes.get(at) {
        let hex = |offset: usize| bytes.get(at + offset).and_then(|digit| char::from(*digit).to_digit(16));
        if let (b'%', Some(high), Some(low)) = (byte, hex(1), hex(2)) {
            out.push(u8::try_from(high * 16 + low).unwrap_or(b'%'));
            at += 3;
        } else {
            out.push(byte);
            at += 1;
        }
    }
    String::from_utf8_lossy(&out).into_owned()
}

/// Every reference entry the declarations and the exported sound tables
/// require that the pages lack.
#[must_use]
pub fn entries(declarations: &Declarations, kinds: &Value, pages: &[Page]) -> Vec<Finding> {
    let mut required = required_anchors(declarations);
    // The browser's own export of `nt.sound.kinds` (api/generated/
    // nt-audio-kinds.json, which its test sound_tables compares with the
    // prelude): every kind, setting, preset tone and drum has its row.
    let settings = required.entry(SETTINGS_PAGE.to_owned()).or_default();
    for (kind, description) in kinds.get("kinds").and_then(Value::as_object).unwrap_or_default() {
        settings.insert(kind.clone());
        for (member, part) in [("settings", None), ("presets", Some("preset")), ("drums", Some("drum"))] {
            for entry in description.get(member).and_then(Value::as_array).unwrap_or_default() {
                let name = entry.get("name").map_or_else(|| entry.shown(), Value::shown);
                settings.insert(match part {
                    Some(part) => format!("{kind}.{part}.{name}"),
                    None => format!("{kind}.{name}"),
                });
            }
        }
    }
    let mut findings = Vec::new();
    for (page, anchors) in required {
        let held: BTreeSet<String> =
            pages.iter().find(|written| written.path == page).map(|written| attribute_values(&written.html, "id").into_iter().collect()).unwrap_or_default();
        for anchor in anchors.difference(&held) {
            findings.push(Finding {
                kind: "entry",
                file: page.clone(),
                detail: anchor.clone(),
                line: 0,
                message: format!("{anchor} is offered by the declarations but has no reference entry on {page}"),
            });
        }
    }
    findings
}

/// The paths of `nt` written in `text`, each with its line: `nt.` and the
/// names after it, not part of a longer word or a file's name.
#[must_use]
pub fn names_in(text: &str) -> Vec<(usize, String)> {
    const FILE_ENDINGS: &[&str] = &["ts", "js", "mts", "json", "md", "html"];
    let mut found = Vec::new();
    for (index, line) in text.lines().enumerate() {
        let mut from = 0;
        while let Some(offset) = line.get(from..).and_then(|rest| rest.find("nt.")) {
            let start = from + offset;
            from = start + 3;
            let before = line.get(..start).and_then(|head| head.chars().next_back());
            if before.is_some_and(|character| character.is_alphanumeric() || matches!(character, '_' | '$' | '.' | '/' | '-')) {
                continue;
            }
            let mut end = start + 2;
            loop {
                let rest = line.get(end + 1..).unwrap_or_default();
                let length = rest.find(|character: char| !(character.is_alphanumeric() || character == '_' || character == '$')).unwrap_or(rest.len());
                if length == 0 || rest.starts_with(|first: char| first.is_ascii_digit()) || line.get(end..=end) != Some(".") {
                    break;
                }
                end += 1 + length;
            }
            let path = line.get(start..end).unwrap_or_default();
            let last = path.rsplit('.').next().unwrap_or_default();
            if path.len() > 2 && !FILE_ENDINGS.contains(&last) {
                found.push((index + 1, path.to_owned()));
            }
            from = end.max(from);
        }
    }
    found
}

/// Whether the path `path` is declared: `None` if it is, or as far as the
/// declarations say; else the part that is not, and why.
#[must_use]
pub fn undeclared(declarations: &Declarations, path: &str) -> Option<(String, String)> {
    let mut scope = declarations.scope("Nt");
    let mut owner = "`Nt`".to_owned();
    let mut walked = String::from("nt");
    for segment in path.split('.').skip(1) {
        walked.push('.');
        walked.push_str(segment);
        let next = match scope {
            Scope::Unknown => return None,
            Scope::Any(given) => given,
            Scope::Known(members) => {
                let found = members.iter().find(|(_, member)| member.name == segment).map(|(_, member)| member);
                let index = members.iter().find_map(|(_, member)| if let MemberKind::Index(given) = &member.kind { Some(given.clone()) } else { None });
                match (found, index) {
                    (Some(member), _) => match &member.kind {
                        MemberKind::Property(given) => given.clone(),
                        _ => return None,
                    },
                    (None, Some(given)) => given,
                    (None, None) => return Some((walked, format!("{owner} has no member `{segment}`"))),
                }
            }
        };
        owner = crate::dts::named_type(&next).map_or_else(|| format!("the type of `{walked}`"), |name| format!("`{name}`"));
        scope = declarations.scope(&next);
    }
    None
}

/// Every `nt.` name a Markdown source uses that the declarations do not
/// declare, once a file for each name.
#[must_use]
pub fn names(declarations: &Declarations, sources: &[(String, String)]) -> Vec<Finding> {
    let mut findings = Vec::new();
    for (source, text) in sources {
        let mut seen = BTreeSet::new();
        for (line, path) in names_in(text) {
            if let Some((part, why)) = undeclared(declarations, &path)
                && seen.insert(part.clone())
            {
                findings.push(Finding { kind: "name", file: source.clone(), detail: part.clone(), line, message: format!("{part} is not declared: {why}") });
            }
        }
    }
    findings
}

/// Every link of the pages that does not resolve: to a page or file of
/// the set, and to an anchor of that page or of `PROTOCOL.html`; and any
/// page that holds a script.
#[must_use]
pub fn links(pages: &[Page], protocol_ids: &BTreeSet<String>, root: &Path) -> Vec<Finding> {
    let ids: BTreeMap<&str, BTreeSet<String>> =
        pages.iter().map(|page| (page.path.as_str(), attribute_values(&page.html, "id").into_iter().collect())).collect();
    let mut findings = Vec::new();
    for page in pages {
        if page.html.to_ascii_lowercase().contains("<script") {
            findings.push(Finding {
                kind: "script",
                file: page.source.clone(),
                detail: page.path.clone(),
                line: 0,
                message: format!("{} holds a script; the pages have none", page.path),
            });
        }
        let mut seen = BTreeSet::new();
        for href in attribute_values(&page.html, "href") {
            if is_external(&href) || !seen.insert(href.clone()) {
                continue;
            }
            let (path, fragment) = split_fragment(&href);
            let fragment = fragment.map(percent_decoded);
            let target = if path.is_empty() { Some(page.path.clone()) } else { resolve(&page.path, &percent_decoded(path)) };
            let broken =
                |why: String| Finding { kind: "link", file: page.source.clone(), detail: href.clone(), line: 0, message: format!("the link {href} {why}") };
            let Some(target) = target else {
                findings.push(broken("leaves the set".into()));
                continue;
            };
            if target == crate::page::STYLE_FILE {
                continue;
            }
            let anchors = if target == PROTOCOL { Some(protocol_ids) } else { ids.get(target.as_str()) };
            match anchors {
                Some(anchors) => {
                    if fragment.is_some_and(|fragment| !fragment.is_empty() && !anchors.contains(&fragment)) {
                        findings.push(broken(format!("names an anchor {target} does not have")));
                    }
                }
                None => {
                    if has_extension(&target, "md") || has_extension(&target, "html") || !root.join(&target).is_file() {
                        findings.push(broken("goes to no page or file of the set".into()));
                    }
                }
            }
        }
    }
    findings
}

/// The repository files outside the pages that the pages link to, which a
/// build copies beside them.
#[must_use]
pub fn linked_files(pages: &[Page], root: &Path) -> BTreeSet<String> {
    let written: BTreeSet<&str> = pages.iter().map(|page| page.path.as_str()).collect();
    let mut files = BTreeSet::new();
    for page in pages {
        for href in attribute_values(&page.html, "href") {
            let (path, _) = split_fragment(&href);
            if is_external(&href) || path.is_empty() {
                continue;
            }
            if let Some(target) = resolve(&page.path, &percent_decoded(path))
                && target != PROTOCOL
                && target != crate::page::STYLE_FILE
                && !written.contains(target.as_str())
                && !has_extension(&target, "md")
                && root.join(&target).is_file()
            {
                files.insert(target);
            }
        }
    }
    files
}

/// Every reference area's page path, for the index.
#[must_use]
pub fn reference_pages() -> Vec<(&'static str, &'static str)> {
    let mut out: Vec<(&'static str, &'static str)> = AREAS.iter().map(|area| (area.page, area.title)).collect();
    out.push((SETTINGS_PAGE, "Sound settings by device"));
    out
}

#[cfg(test)]
#[allow(clippy::unwrap_used, reason = "a test")]
mod tests {
    use super::*;

    #[test]
    fn finds_names_but_not_files_or_longer_words() {
        let found = names_in("Use `nt.regis.drawing(id)` and nt.sound.kinds.synth808.drums; not nt.d.ts, cnt.x, api/nt.d.ts or nt.\nnt.log.");
        let paths: Vec<&str> = found.iter().map(|(_, path)| path.as_str()).collect();
        assert_eq!(paths, ["nt.regis.drawing", "nt.sound.kinds.synth808.drums", "nt.log"]);
        assert_eq!(found.last().unwrap().0, 2);
    }

    #[test]
    fn resolves_names_through_the_declarations() {
        let text = "interface Nt { readonly page: { title: string }; readonly kinds: { readonly [K in Kind]: Description }; log(): void; }\ninterface Description { readonly drums: string; }\n";
        let declarations = Declarations::read(&[("x.d.ts".into(), text.into())]).unwrap();
        assert_eq!(undeclared(&declarations, "nt.page.title"), None);
        assert_eq!(undeclared(&declarations, "nt.kinds.synth808.drums"), None);
        assert_eq!(undeclared(&declarations, "nt.log"), None);
        assert_eq!(undeclared(&declarations, "nt.page.query").map(|(part, _)| part), Some("nt.page.query".into()));
        assert_eq!(undeclared(&declarations, "nt.shared.get").map(|(part, _)| part), Some("nt.shared".into()));
        assert_eq!(percent_decoded("a%C3%A9b%2"), "a\u{e9}b%2");
    }
}
