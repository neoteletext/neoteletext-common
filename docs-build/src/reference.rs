//! The generated reference (DEC-8012 item 1): one page for each area of
//! `nt`, made from the declarations that `api/tools/generate.mts` writes
//! from the schemas, the limits cards, and the sound tables the browser
//! exports. Each member has an entry with its name, signature, parameters,
//! the errors and limits its documentation names, and a link to the
//! section of `docs/script-api.md` about it where there is one.

use std::collections::{BTreeMap, BTreeSet};
use std::fmt::Write as _;

use crate::dts::{self, Declarations, Item, ItemKind, Member, MemberKind, Scope};
use crate::json::Value;
use crate::markdown::Heading;
use crate::page::{escape, to_root};

/// The specification the entries link into, as a page of the set.
pub const SPECIFICATION_PAGE: &str = "docs/script-api.html";
/// The sound settings page, which the sound tables make.
pub const SETTINGS_PAGE: &str = "reference/sound-settings.html";
/// How deep the namespace is followed from an area's root: `nt.a.b.c.d`.
const MAX_NAMESPACE_DEPTH: usize = 6;

/// One area of `nt` and its reference page.
pub struct Area {
    /// The page, from the output's root.
    pub page: &'static str,
    /// Its title.
    pub title: &'static str,
    /// The declaration files whose declarations it documents.
    pub files: &'static [&'static str],
    /// Its root's path in `nt` and the type of that root.
    pub root: (&'static str, &'static str),
    /// The limits card of its renderer, if it has one.
    pub limits: Option<&'static str>,
    /// The numbers of the sections of script-api.md about it.
    pub sections: &'static [&'static str],
}

/// The areas: the common core, the three renderers and the sound API
/// (script-api.md sections 3, 4, 5, 6, 7 and 3.5). The sound settings page
/// is made from the tables, below.
pub const AREAS: &[Area] = &[
    Area {
        page: "reference/common.html",
        title: "The common core: nt",
        files: &["api/generated/nt-common.d.ts"],
        root: ("nt", "Nt"),
        limits: None,
        sections: &["3", "4", "8", "9"],
    },
    Area {
        page: "reference/teletext.html",
        title: "Teletext: nt.teletext",
        files: &["api/generated/nt-teletext.d.ts"],
        root: ("nt.teletext", "Teletext"),
        limits: Some("api/limits/nt-teletext.limits.json"),
        sections: &["5"],
    },
    Area {
        page: "reference/regis.html",
        title: "ReGIS: nt.regis",
        files: &["api/generated/nt-regis.d.ts"],
        root: ("nt.regis", "Regis"),
        limits: Some("api/limits/nt-regis.limits.json"),
        sections: &["6"],
    },
    Area {
        page: "reference/naplps.html",
        title: "NAPLPS: nt.naplps",
        files: &["api/generated/nt-naplps.d.ts"],
        root: ("nt.naplps", "Naplps"),
        limits: Some("api/limits/nt-naplps.limits.json"),
        sections: &["7"],
    },
    Area {
        page: "reference/sound.html",
        title: "Sound: nt.sound",
        files: &["api/declarations/nt-audio.d.ts", "api/generated/nt-audio-limits.d.ts"],
        root: ("nt.sound", "Sound"),
        limits: Some("api/limits/nt-audio.limits.json"),
        sections: &["3.5"],
    },
];

/// The declaration file the sound settings page documents beside the tables.
pub const SETTINGS_FILE: &str = "api/generated/nt-audio-settings.d.ts";
/// The sound tables the browser exports (DEC-8012 item 1).
pub const TABLES_FILE: &str = "api/schemas/nt-audio.tables.json";

/// One path of the namespace: `nt.regis.drawing` and the member it is.
#[derive(Debug, Clone)]
pub struct NamespacePath {
    /// The path.
    pub path: String,
    /// The interface that declares the member, if one does.
    pub owner: Option<String>,
    /// The member.
    pub member: Member,
    /// The area's page.
    pub page: &'static str,
}

/// Every path of `nt` an area offers, from its root, following each
/// property whose type is declared in the area's files.
#[must_use]
pub fn namespace(declarations: &Declarations, area: &Area) -> Vec<NamespacePath> {
    let mut out = Vec::new();
    let mut seen = BTreeSet::new();
    walk(declarations, area, area.root.0, area.root.1, 0, &mut seen, &mut out);
    out
}

fn walk(declarations: &Declarations, area: &Area, prefix: &str, type_text: &str, depth: usize, seen: &mut BTreeSet<String>, out: &mut Vec<NamespacePath>) {
    if depth > MAX_NAMESPACE_DEPTH {
        return;
    }
    let Scope::Known(members) = declarations.scope(type_text) else { return };
    let mut names = BTreeSet::new();
    for (owner, member) in members {
        if member.name.starts_with(['[', '(']) || member.name == "new" || !names.insert(member.name.clone()) {
            continue;
        }
        let path = format!("{prefix}.{}", member.name);
        let next = match &member.kind {
            MemberKind::Property(type_text) => Some(type_text.clone()),
            _ => None,
        };
        out.push(NamespacePath { path: path.clone(), owner, member, page: area.page });
        let Some(next) = next else { continue };
        // A property's own members are followed when its type is the area's,
        // or an object type written in place; another area's root is that
        // area's to list.
        let inline = next.trim_start_matches("readonly ").trim_start().starts_with('{');
        let own = dts::named_type(&next)
            .and_then(|name| declarations.file_of(&name))
            .and_then(|file| declarations.files.get(file))
            .is_some_and(|file| area.files.contains(&file.path.as_str()));
        if (inline || own) && seen.insert(format!("{path}:{next}")) {
            walk(declarations, area, &path, &next, depth + 1, seen, out);
        }
    }
}

/// Every interface member's anchor and every type's anchor that the
/// reference pages hold, by page, as the declarations require them: the
/// check's own reading, made apart from the pages' writing.
#[must_use]
pub fn required_anchors(declarations: &Declarations) -> BTreeMap<String, BTreeSet<String>> {
    let mut required: BTreeMap<String, BTreeSet<String>> = BTreeMap::new();
    for file in &declarations.files {
        let Some(page) = page_of_file(&file.path) else { continue };
        let anchors = required.entry(page.to_owned()).or_default();
        for item in &file.items {
            if matches!(item.kind, ItemKind::Section) {
                continue;
            }
            anchors.insert(item.name.clone());
            if let ItemKind::Interface { members, .. } = &item.kind {
                for member in members {
                    if !member.name.starts_with(['[', '(']) && member.name != "new" {
                        anchors.insert(format!("{}.{}", item.name, member.name));
                    }
                }
            }
        }
    }
    for area in AREAS {
        let anchors = required.entry(area.page.to_owned()).or_default();
        anchors.extend(namespace(declarations, area).into_iter().map(|path| path.path));
    }
    required
}

/// The reference page that documents the declarations of `file`.
#[must_use]
pub fn page_of_file(file: &str) -> Option<&'static str> {
    if file == SETTINGS_FILE {
        return Some(SETTINGS_PAGE);
    }
    AREAS.iter().find(|area| area.files.contains(&file)).map(|area| area.page)
}

/// What the pages are made from.
pub struct Sources<'a> {
    /// The declarations.
    pub declarations: &'a Declarations,
    /// The limits cards, by path.
    pub limits: &'a BTreeMap<String, Value>,
    /// The sound tables.
    pub tables: &'a Value,
    /// The headings of script-api.md.
    pub specification: &'a [Heading],
}

/// A limits card entry's anchor on its area's page.
fn limit_anchor(name: &str) -> String {
    format!("limit-{name}")
}

impl Sources<'_> {
    /// The link from `page` to the declaration of the type `name`.
    fn type_href(&self, page: &str, name: &str) -> Option<String> {
        let file = self.declarations.file_of(name)?;
        let target = page_of_file(&self.declarations.files.get(file)?.path)?;
        Some(if target == page { format!("#{name}") } else { format!("{}{target}#{name}", to_root(page)) })
    }

    /// A type or signature with each declared type's name linked.
    fn linked(&self, page: &str, text: &str) -> String {
        dts::linked(text, &|word| self.type_href(page, word))
    }

    /// The heading of script-api.md about `name` (a member's name) or
    /// `path` (its path in `nt`), within the area's sections: one whose code
    /// names the path or the member, else one whose words name the member.
    fn specification_heading(&self, area: Option<&Area>, path: Option<&str>, name: &str) -> Option<&Heading> {
        let sections = area.map_or(&[][..], |area| area.sections);
        let in_area = |heading: &&Heading| {
            sections.iter().any(|section| {
                let number = heading.text.split_whitespace().next().unwrap_or_default();
                number == *section || number.starts_with(&format!("{section}."))
            })
        };
        let code_names = |heading: &&Heading| {
            heading.code.iter().any(|code| {
                let code = code.trim_end_matches("()");
                path.is_some_and(|path| code == path) || code == name || code.ends_with(&format!(".{name}"))
            })
        };
        if let Some(heading) = self.specification.iter().filter(in_area).find(code_names) {
            return Some(heading);
        }
        if let Some(path) = path
            && let Some(heading) = self.specification.iter().find(|heading| heading.code.iter().any(|code| code.trim_end_matches("()") == path))
        {
            return Some(heading);
        }
        let words = |heading: &&Heading| {
            const LEAST_NAME: usize = 5;
            let joined: String = heading.text.chars().filter(|character| character.is_alphanumeric()).collect::<String>().to_lowercase();
            name.len() >= LEAST_NAME && joined.contains(&name.to_lowercase())
        };
        self.specification.iter().filter(in_area).find(words)
    }

    /// The limits named in `text`: each constant written in capitals, linked
    /// to its card entry on `page` when the card has it, else to section 10.6.
    fn limits_named(&self, page: &str, area: Option<&Area>, text: &str) -> Vec<String> {
        let mut found = BTreeSet::new();
        for word in text.split(|character: char| !(character.is_ascii_alphanumeric() || character == '_')) {
            let is_constant = word.len() > 3
                && word.contains('_')
                && word.chars().all(|character| character.is_ascii_uppercase() || character.is_ascii_digit() || character == '_');
            if is_constant && word.starts_with(|first: char| first.is_ascii_uppercase()) {
                found.insert(word.to_owned());
            }
        }
        let card = area.and_then(|area| area.limits).and_then(|path| self.limits.get(path));
        let bounds = self.specification.iter().find(|heading| heading.text.starts_with("10.6 "));
        found
            .into_iter()
            .map(|constant| {
                let entry = card.and_then(|card| card.get("entries")).and_then(Value::as_array).unwrap_or_default().iter().find(|entry| {
                    let rust = entry.get("rust").and_then(|rust| rust.get("constant")).and_then(Value::as_str);
                    let reference = entry.get("source").and_then(|source| source.get("reference")).and_then(Value::as_str);
                    rust == Some(&constant) || reference.is_some_and(|reference| reference.ends_with(&format!("::{constant}")))
                });
                match (entry.and_then(|entry| entry.get("name")).and_then(Value::as_str), bounds) {
                    (Some(name), _) => format!("<a href=\"#{}\"><code>{}</code></a>", escape(&limit_anchor(name)), escape(&constant)),
                    (None, Some(bounds)) => {
                        format!("<a href=\"{}{SPECIFICATION_PAGE}#{}\"><code>{}</code></a>", to_root(page), escape(&bounds.anchor), escape(&constant))
                    }
                    (None, None) => format!("<code>{}</code>", escape(&constant)),
                }
            })
            .collect()
    }

    /// The reference page of `area`.
    #[must_use]
    pub fn area_page(&self, area: &Area) -> String {
        let page = area.page;
        let mut out = String::new();
        let _ = writeln!(out, "<h1>{}</h1>", escape(area.title));
        let _ = writeln!(
            out,
            "<p>Generated from <code>{}</code> (which <code>api/tools/generate.mts</code> writes from the schemas of <code>api/schemas/</code>, the limits cards and the method signatures). Each entry gives a name, its signature, its parameters, the errors and limits its documentation names, and the section of the <a href=\"{}{SPECIFICATION_PAGE}\">specification</a> about it.</p>",
            area.files.join("</code>, <code>"),
            to_root(page)
        );
        for file in self.declarations.files.iter().filter(|file| area.files.contains(&file.path.as_str())) {
            out.push_str(&paragraphs(&file.header));
        }
        out.push_str("<h2 id=\"namespace\">The namespace</h2>\n<table>\n<tr><th>Name</th><th>Declared as</th></tr>\n");
        for path in namespace(self.declarations, area) {
            let entry = path.owner.as_ref().map_or_else(
                || escape(&path.member.text),
                |owner| {
                    let target = self
                        .declarations
                        .member_file(owner, &path.member.name)
                        .and_then(|file| self.declarations.files.get(file))
                        .and_then(|file| page_of_file(&file.path))
                        .filter(|target| *target != page)
                        .map(|target| format!("{}{target}", to_root(page)))
                        .unwrap_or_default();
                    format!("<a href=\"{target}#{owner}.{name}\">{owner}.{name}</a>", name = escape(&path.member.name))
                },
            );
            let elsewhere = match &path.member.kind {
                MemberKind::Property(type_text) => dts::named_type(type_text)
                    .and_then(|name| AREAS.iter().find(|other| other.root.1 == name && other.page != page))
                    .map(|other| format!(" (<a href=\"{}{}\">{}</a>)", to_root(page), other.page, escape(other.title)))
                    .unwrap_or_default(),
                _ => String::new(),
            };
            let _ = writeln!(out, "<tr id=\"{0}\"><td><code>{0}</code></td><td>{entry}{elsewhere}</td></tr>", escape(&path.path));
        }
        out.push_str("</table>\n");
        if let Some(card) = area.limits.and_then(|path| self.limits.get(path)) {
            out.push_str(&limits_table(card, area.limits.unwrap_or_default()));
        }
        out.push_str("<h2 id=\"declarations\">The declarations</h2>\n");
        let paths: BTreeMap<String, String> =
            namespace(self.declarations, area).into_iter().filter_map(|path| Some((format!("{}.{}", path.owner?, path.member.name), path.path))).collect();
        let mut ids = BTreeSet::new();
        for file in self.declarations.files.iter().filter(|file| area.files.contains(&file.path.as_str())) {
            for item in &file.items {
                out.push_str(&self.item(page, Some(area), item, &paths, &mut ids));
            }
        }
        out
    }

    /// One declaration's entry, and its members'.
    fn item(&self, page: &str, area: Option<&Area>, item: &Item, paths: &BTreeMap<String, String>, ids: &mut BTreeSet<String>) -> String {
        let mut out = String::new();
        let id = |ids: &mut BTreeSet<String>, anchor: &str| if ids.insert(anchor.to_owned()) { format!(" id=\"{}\"", escape(anchor)) } else { String::new() };
        let name = escape(&item.name);
        match &item.kind {
            ItemKind::Section => {
                let _ = writeln!(out, "<h3 class=\"part\">{}</h3>", escape(&item.name));
            }
            ItemKind::Alias(text) => {
                let _ = writeln!(out, "<section class=\"entry\"{}>\n<h3>type {name}</h3>", id(ids, &item.name));
                out.push_str(&paragraphs(&item.doc));
                let _ = writeln!(out, "<pre><code>type {name}{} = {};</code></pre>\n</section>", escape(&item.generics), self.linked(page, text));
            }
            ItemKind::Const(text) => {
                let _ = writeln!(out, "<section class=\"entry\"{}>\n<h3>const {name}</h3>", id(ids, &item.name));
                out.push_str(&paragraphs(&item.doc));
                let _ = writeln!(out, "<pre><code>declare const {name}: {};</code></pre>\n</section>", self.linked(page, text));
            }
            ItemKind::Function(text) => {
                let _ = writeln!(out, "<section class=\"entry\"{}>\n<h3>function {name}</h3>", id(ids, &item.name));
                out.push_str(&paragraphs(&item.doc));
                let _ = writeln!(out, "<pre><code>declare function {name}{};</code></pre>", self.linked(page, text));
                out.push_str(&self.facts(page, area, None, &item.name, &item.doc, text, &[]));
                out.push_str("</section>\n");
            }
            ItemKind::Interface { class, extends, members } => {
                let keyword = if *class { "class" } else { "interface" };
                let _ = writeln!(out, "<section class=\"entry\"{}>\n<h3>{keyword} {name}{}</h3>", id(ids, &item.name), escape(&item.generics));
                out.push_str(&paragraphs(&item.doc));
                if !extends.is_empty() {
                    let list: Vec<String> = extends.iter().map(|base| format!("<code>{}</code>", self.linked(page, base))).collect();
                    let _ = writeln!(out, "<p>Extends {}.</p>", list.join(", "));
                }
                let mut grouped: Vec<(&str, Vec<&Member>)> = Vec::new();
                for member in members {
                    match grouped.iter_mut().find(|(name, _)| *name == member.name) {
                        Some((_, list)) => list.push(member),
                        None => grouped.push((&member.name, vec![member])),
                    }
                }
                for (member_name, overloads) in grouped {
                    let anchor = format!("{}.{member_name}", item.name);
                    out.push_str(&self.member(page, area, &anchor, paths.get(&anchor).map(String::as_str), member_name, &overloads, ids));
                }
                out.push_str("</section>\n");
            }
        }
        out
    }

    /// One member's entry: every overload's signature, its documentation, its
    /// parameters, errors and limits, and the specification's section.
    #[allow(clippy::too_many_arguments, reason = "the entry's parts, each from its own place")]
    fn member(
        &self,
        page: &str,
        area: Option<&Area>,
        anchor: &str,
        path: Option<&str>,
        name: &str,
        overloads: &[&Member],
        ids: &mut BTreeSet<String>,
    ) -> String {
        let mut out = String::new();
        let id =
            if name.starts_with(['[', '(']) || name == "new" || !ids.insert(anchor.to_owned()) { String::new() } else { format!(" id=\"{}\"", escape(anchor)) };
        let shown = path.unwrap_or(name);
        let _ = writeln!(out, "<div class=\"entry\"{id}>\n<h4><code>{}</code></h4>", escape(shown));
        out.push_str("<pre><code>");
        for member in overloads {
            out.push_str(&self.linked(page, &member.text));
            out.push_str(";\n");
        }
        out.push_str("</code></pre>\n");
        let doc: Vec<&str> = overloads.iter().map(|member| member.doc.as_str()).filter(|doc| !doc.is_empty()).collect();
        for text in &doc {
            out.push_str(&paragraphs(text));
        }
        let mut parameters = Vec::new();
        for member in overloads {
            if let MemberKind::Method { parameters: list } = &member.kind {
                parameters.extend(list.iter().cloned());
            }
        }
        parameters.dedup();
        let signatures: String = overloads.iter().map(|member| member.text.as_str()).collect::<Vec<_>>().join(" ");
        out.push_str(&self.facts(page, area, path, name, &doc.join(" "), &signatures, &parameters));
        out.push_str("</div>\n");
        out
    }

    /// The parameters, errors, limits and specification section of an entry.
    #[allow(clippy::too_many_arguments, reason = "the entry's parts, each from its own place")]
    fn facts(&self, page: &str, area: Option<&Area>, path: Option<&str>, name: &str, doc: &str, signature: &str, parameters: &[String]) -> String {
        let mut out = String::from("<dl>\n");
        if !parameters.is_empty() {
            out.push_str("<dt>Parameters</dt>\n");
            for parameter in parameters {
                let _ = writeln!(out, "<dd><code>{}</code></dd>", self.linked(page, parameter));
            }
        }
        let errors: Vec<&str> =
            sentences(doc).into_iter().filter(|sentence| ["TypeError", "RangeError", "refus", "throws"].iter().any(|word| sentence.contains(word))).collect();
        out.push_str("<dt>Errors</dt>\n");
        if errors.is_empty() {
            let rules = self.specification.iter().find(|heading| heading.text.starts_with("3.8 "));
            let _ = writeln!(
                out,
                "<dd>None named here; every call follows the API's rules for errors{}.</dd>",
                rules
                    .map(|heading| format!(" (<a href=\"{}{SPECIFICATION_PAGE}#{}\">section 3.8</a>)", to_root(page), escape(&heading.anchor)))
                    .unwrap_or_default()
            );
        }
        for sentence in errors {
            let _ = writeln!(out, "<dd>{}</dd>", inline(sentence));
        }
        let limits = self.limits_named(page, area, &format!("{doc} {signature}"));
        if !limits.is_empty() {
            let _ = writeln!(out, "<dt>Limits</dt>\n<dd>{}</dd>", limits.join(", "));
        }
        out.push_str("</dl>\n");
        if let Some(heading) = self.specification_heading(area, path, name) {
            let _ = writeln!(
                out,
                "<p class=\"see\">Specified in <a href=\"{}{SPECIFICATION_PAGE}#{}\">{}</a>.</p>",
                to_root(page),
                escape(&heading.anchor),
                escape(&heading.text)
            );
        }
        out
    }

    /// The sound settings page: every kind's settings from the tables, with
    /// names, choices, units and laws, and the settings types' declarations.
    #[must_use]
    pub fn settings_page(&self) -> String {
        let page = SETTINGS_PAGE;
        let mut out = String::new();
        out.push_str("<h1>Sound settings by device</h1>\n");
        let _ = writeln!(
            out,
            "<p>Generated from <code>{TABLES_FILE}</code>, the instruments' tables as the browser's script library exports them from the engine (the same code that writes the prelude's <code>nt.sound.kinds</code>), and from <code>{SETTINGS_FILE}</code>, the settings types generated from them. A setting is set by name with a device's <code>set</code> (<a href=\"{}{SPECIFICATION_PAGE}\">specification</a> section 3.5.4).</p>",
            to_root(page)
        );
        if let Some(engine) = self.tables.get("engine").and_then(Value::as_str) {
            let _ = writeln!(out, "<p>The engine's commit the tables were read at: <code>{}</code>.</p>", escape(engine));
        }
        let kinds = self.tables.get("kinds").and_then(Value::as_array).unwrap_or_default();
        out.push_str("<ul>\n");
        for kind in kinds {
            let name = kind.get("kind").and_then(Value::as_str).unwrap_or_default();
            let _ = writeln!(out, "<li><a href=\"#{0}\">{0}</a></li>", escape(name));
        }
        out.push_str("</ul>\n");
        for kind in kinds {
            out.push_str(&kind_section(page, kind));
        }
        out.push_str("<h2 id=\"declarations\">The declarations</h2>\n");
        let mut ids = BTreeSet::new();
        let paths = BTreeMap::new();
        for file in self.declarations.files.iter().filter(|file| file.path == SETTINGS_FILE) {
            out.push_str(&paragraphs(&file.header));
            for item in &file.items {
                out.push_str(&self.settings_item(page, item, &paths, &mut ids));
            }
        }
        out
    }

    /// A settings declaration: the kinds' settings interfaces are long, and
    /// each member's entry points to the kind's table rather than repeating it.
    fn settings_item(&self, page: &str, item: &Item, paths: &BTreeMap<String, String>, ids: &mut BTreeSet<String>) -> String {
        let ItemKind::Interface { members, .. } = &item.kind else { return self.item(page, None, item, paths, ids) };
        let mut out = String::new();
        let _ = writeln!(out, "<section class=\"entry\" id=\"{0}\">\n<h3>interface {0}</h3>", escape(&item.name));
        out.push_str(&paragraphs(&item.doc));
        for member in members {
            let anchor = format!("{}.{}", item.name, member.name);
            let _ = writeln!(
                out,
                "<div class=\"entry\" id=\"{}\">\n<h4><code>{}</code></h4>\n<p>{}'s {}: see <a href=\"#{}\">its table</a>.</p>\n</div>",
                escape(&anchor),
                escape(&member.name),
                escape(&member.name),
                escape(&item.name),
                escape(&member.name)
            );
            ids.insert(anchor);
        }
        out.push_str("</section>\n");
        out
    }
}

/// One kind's section of the settings page: its settings, presets and drums.
fn kind_section(page: &str, kind: &Value) -> String {
    let field = |name: &str| kind.get(name).map(Value::shown).unwrap_or_default();
    let name = field("kind");
    let mut out = String::new();
    let _ = writeln!(out, "<h2 id=\"{0}\">{0}</h2>", escape(&name));
    let document = field("document");
    let _ = writeln!(
        out,
        "<p>Code {}, variant {}; its family document is <a href=\"{}docs/{}\">{}</a>.</p>",
        escape(&field("code")),
        escape(&field("variant")),
        to_root(page),
        escape(&crate::markdown::page_of(&document)),
        escape(&document)
    );
    out.push_str("<table>\n<tr><th>Setting</th><th>Range</th><th>Choices</th><th>Start</th><th>Unit</th><th>Law</th><th>Group</th><th>Notes</th></tr>\n");
    for setting in kind.get("settings").and_then(Value::as_array).unwrap_or_default() {
        let value = |member: &str| setting.get(member).map(Value::shown).unwrap_or_default();
        let positions: Vec<String> = setting.get("positions").and_then(Value::as_array).unwrap_or_default().iter().map(Value::shown).collect();
        let choices = if positions.is_empty() {
            String::new()
        } else {
            positions.iter().enumerate().map(|(index, position)| format!("{index}: <code>{}</code>", escape(position))).collect::<Vec<_>>().join(", ")
        };
        let law = setting.get("law").and_then(|law| law.get("text")).and_then(Value::as_str).unwrap_or_default();
        let mut notes = Vec::new();
        if setting.get("settable") == Some(&Value::Bool(false)) {
            notes.push("read only".to_owned());
        }
        if let Some(inert) = setting.get("inert").filter(|inert| **inert != Value::Null) {
            notes.push(format!("inert: {}", escape(&inert.shown())));
        }
        if let Some(priority) = setting.get("priority").filter(|priority| **priority != Value::Null) {
            notes.push(format!("priority: {}", escape(&priority.shown())));
        }
        let setting_name = value("name");
        let _ = writeln!(
            out,
            "<tr id=\"{}.{}\"><td><code>{}</code></td><td>{} to {}</td><td>{choices}</td><td>{}</td><td>{}</td><td>{}</td><td>{}</td><td>{}</td></tr>",
            escape(&name),
            escape(&setting_name),
            escape(&setting_name),
            escape(&value("least")),
            escape(&value("greatest")),
            escape(&value("start")),
            escape(&value("unit")),
            escape(law),
            escape(&value("group")),
            notes.join("; ")
        );
    }
    out.push_str("</table>\n");
    for (member, label, part) in [("presets", "Preset tones", "preset"), ("drums", "Drums", "drum")] {
        let list = kind.get(member).and_then(Value::as_array).unwrap_or_default();
        if list.is_empty() {
            continue;
        }
        let _ = writeln!(out, "<h3>{label}</h3>\n<ul>");
        for entry in list {
            let entry_name = entry.get("name").map_or_else(|| entry.shown(), Value::shown);
            let detail = entry.get("key").map(|key| format!(" (key {})", escape(&key.shown()))).unwrap_or_default();
            let _ = writeln!(out, "<li id=\"{}.{part}.{}\"><code>{}</code>{detail}</li>", escape(&name), escape(&entry_name), escape(&entry_name));
        }
        out.push_str("</ul>\n");
    }
    out
}

/// A limits card as a table, each entry with its anchor.
fn limits_table(card: &Value, path: &str) -> String {
    let mut out = String::new();
    let interface = card.get("interface").and_then(Value::as_str).unwrap_or_default();
    let _ = writeln!(
        out,
        "<h2 id=\"limits\">Limits</h2>\n<p>From <code>{}</code>, the <code>{}</code> card: each bound's value and where it comes from.</p>",
        escape(path),
        escape(interface)
    );
    if let Some(description) = card.get("description").and_then(Value::as_str) {
        out.push_str(&paragraphs(description));
    }
    out.push_str("<table>\n<tr><th>Name</th><th>Value</th><th>Source</th><th>What it bounds</th></tr>\n");
    for entry in card.get("entries").and_then(Value::as_array).unwrap_or_default() {
        let value = |member: &str| entry.get(member).map(Value::shown).unwrap_or_default();
        let source = entry
            .get("source")
            .map(|source| {
                format!("{}: {}", source.get("kind").map(Value::shown).unwrap_or_default(), source.get("reference").map(Value::shown).unwrap_or_default())
            })
            .unwrap_or_default();
        let name = value("name");
        // An entry no script reaches says why (DEC-8343 item 1).
        let informative =
            entry.get("informative").map(|reason| format!(" <em>Informative, no script reaches it:</em> {}", inline(&reason.shown()))).unwrap_or_default();
        let _ = writeln!(
            out,
            "<tr id=\"{}\"><td><code>{}</code></td><td>{}</td><td>{}</td><td>{}{informative}</td></tr>",
            escape(&limit_anchor(&name)),
            escape(&name),
            escape(&value("value")),
            escape(&source),
            inline(&value("description"))
        );
    }
    out.push_str("</table>\n");
    out
}

/// The sentences of a comment.
fn sentences(text: &str) -> Vec<&str> {
    let mut out = Vec::new();
    let mut start = 0;
    let bytes = text.as_bytes();
    for (index, window) in bytes.windows(2).enumerate() {
        if window == b". " && !text.get(..index).is_some_and(|head| head.ends_with("e.g") || head.ends_with("i.e")) {
            out.push(text.get(start..=index).unwrap_or_default().trim());
            start = index + 2;
        }
    }
    let last = text.get(start..).unwrap_or_default().trim();
    if !last.is_empty() {
        out.push(last);
    }
    out
}

/// A comment's text as HTML: escaped, with its `code` spans marked.
fn inline(text: &str) -> String {
    let mut out = String::new();
    for (index, part) in text.split('`').enumerate() {
        if index % 2 == 1 {
            let _ = write!(out, "<code>{}</code>", escape(part));
        } else {
            out.push_str(&escape(part));
        }
    }
    out
}

/// A comment as paragraphs, a line beginning "- " a list item.
fn paragraphs(text: &str) -> String {
    let mut out = String::new();
    let mut list = false;
    for line in text.lines().map(str::trim).filter(|line| !line.is_empty()) {
        if let Some(item) = line.strip_prefix("- ") {
            if !list {
                out.push_str("<ul>\n");
                list = true;
            }
            let _ = writeln!(out, "<li>{}</li>", inline(item));
        } else {
            if list {
                out.push_str("</ul>\n");
                list = false;
            }
            let _ = writeln!(out, "<p>{}</p>", inline(line));
        }
    }
    if list {
        out.push_str("</ul>\n");
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn splits_sentences_and_marks_code() {
        assert_eq!(sentences("One. Two, e.g. this. Three"), ["One.", "Two, e.g. this.", "Three"]);
        assert_eq!(inline("a `b<c>` d"), "a <code>b&lt;c&gt;</code> d");
        assert_eq!(paragraphs("x\n- y\n- z\nw"), "<p>x</p>\n<ul>\n<li>y</li>\n<li>z</li>\n</ul>\n<p>w</p>\n");
    }
}
