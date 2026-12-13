//! neoteletext-common's documentation build (rdm DEC-8010, DEC-8012): turns
//! the Markdown of `docs/`, `docs/audio/`, `docs/quick-reference/` and
//! `guides/` into HTML pages, generates a reference page for each area of
//! `nt` from the script API's declarations, limits cards and sound tables,
//! links them with `PROTOCOL.html` into one set with an index and a
//! navigation bar, and checks the set against the declarations.
//!
//! ```text
//! docs-build check        the checks alone, writing nothing
//! docs-build build OUT    the checks, then the pages written to OUT
//! docs-build report       every finding, as the list of known findings keeps it
//! docs-build members      every member a script can reach, one `AREA<TAB>ID` a line (DEC-8060 as amended)
//! docs-build members --json  the same, with every interface's members, as the conformance suite reads them
//! ```
//!
//! It runs in the repository's root. The checks fail on any finding not in
//! `docs-build/known-drift.txt` and on any line there that is no longer
//! found, so the list only shrinks as the documents are corrected.

mod check;
mod dts;
mod json;
mod markdown;
mod members;
mod page;
mod reference;

use std::collections::{BTreeMap, BTreeSet};
use std::fmt::Write as _;
use std::path::{Path, PathBuf};
use std::process::ExitCode;

use check::{Finding, Page};
use dts::Declarations;
use json::Value;
use markdown::PROTOCOL;
use reference::{AREAS, SETTINGS_FILE, SETTINGS_PAGE, Sources, TABLES_FILE};

/// The folders whose Markdown files are pages of the set, each read alone
/// (not its subfolders).
const MARKDOWN_FOLDERS: &[&str] = &["docs", "docs/audio", "docs/quick-reference", "guides"];
/// The specification the reference links into.
const SPECIFICATION: &str = "docs/script-api.md";
/// The browser's export of `nt.sound.kinds`, which its test `sound_tables`
/// compares with the prelude: the check's account of the sound kinds.
const KINDS_FILE: &str = "api/generated/nt-audio-kinds.json";
/// The findings known when the check was made, each to be corrected.
const KNOWN_FILE: &str = "docs-build/known-drift.txt";
/// The most bytes of one source file read: the largest, `PROTOCOL.html`,
/// is about 1.5 MB.
const MAX_SOURCE_BYTES: u64 = 32 * 1024 * 1024;
/// The findings printed in full before the rest are counted.
const MOST_SHOWN: usize = 50;

fn read(root: &Path, path: &str) -> Result<String, String> {
    let full = root.join(path);
    let size = std::fs::metadata(&full).map_err(|error| format!("{path}: {error}"))?.len();
    if size > MAX_SOURCE_BYTES {
        return Err(format!("{path}: longer than MAX_SOURCE_BYTES"));
    }
    std::fs::read_to_string(&full).map_err(|error| format!("{path}: {error}"))
}

fn read_json(root: &Path, path: &str) -> Result<Value, String> {
    json::parse(&read(root, path)?).map_err(|error| format!("{path}: {error}"))
}

/// The Markdown sources of the set, sorted.
fn markdown_sources(root: &Path) -> Result<Vec<String>, String> {
    let mut sources = Vec::new();
    for folder in MARKDOWN_FOLDERS {
        for entry in std::fs::read_dir(root.join(folder)).map_err(|error| format!("{folder}: {error}"))? {
            let entry = entry.map_err(|error| format!("{folder}: {error}"))?;
            let name = entry.file_name().to_string_lossy().into_owned();
            if markdown::has_extension(&name, "md") && entry.file_type().map_err(|error| format!("{folder}/{name}: {error}"))?.is_file() {
                sources.push(format!("{folder}/{name}"));
            }
        }
    }
    sources.sort();
    Ok(sources)
}

/// Everything the set is made from, and the pages made.
struct Built {
    pages: Vec<Page>,
    findings: Vec<Finding>,
}

/// Every declaration file the areas and the sound settings page are made
/// from, read.
fn read_declarations(root: &Path) -> Result<Declarations, String> {
    let mut declaration_files = Vec::new();
    for path in AREAS.iter().flat_map(|area| area.files.iter().copied()).chain([SETTINGS_FILE]) {
        declaration_files.push((path.to_owned(), read(root, path)?));
    }
    Declarations::read(&declaration_files).map_err(|error| error.to_string())
}

/// The renderers' limits cards, by path.
fn read_limits(root: &Path) -> Result<BTreeMap<String, Value>, String> {
    let mut limits = BTreeMap::new();
    for path in AREAS.iter().filter_map(|area| area.limits) {
        limits.insert(path.to_owned(), read_json(root, path)?);
    }
    Ok(limits)
}

fn build(root: &Path) -> Result<Built, String> {
    let declarations = read_declarations(root)?;
    let limits = read_limits(root)?;
    let tables = read_json(root, TABLES_FILE)?;
    let kinds = read_json(root, KINDS_FILE)?;
    let protocol = read(root, PROTOCOL)?;
    let protocol_ids: BTreeSet<String> = check::attribute_values(&protocol, "id").into_iter().collect();

    // Each path of `nt` with a reference entry, for the code spans that name one.
    let mut reference_paths: BTreeMap<String, String> = BTreeMap::new();
    for area in AREAS {
        reference_paths.insert(area.root.0.to_owned(), format!("{}#namespace", area.page));
        for path in reference::namespace(&declarations, area) {
            reference_paths.entry(path.path.clone()).or_insert_with(|| format!("{}#{}", path.page, path.path));
        }
    }
    let reference_href = |name: &str| reference_paths.get(name).cloned();

    let sources = markdown_sources(root)?;
    let mut texts = Vec::new();
    for source in &sources {
        texts.push((source.clone(), read(root, source)?));
    }
    let mut pages = Vec::new();
    let mut titles = BTreeMap::new();
    let mut specification = Vec::new();
    for (source, text) in &texts {
        let rendered = markdown::render(source, text, &sources, &reference_href);
        let path = markdown::page_of(source);
        if source == SPECIFICATION {
            specification.clone_from(&rendered.headings);
        }
        titles.insert(source.clone(), rendered.title.clone());
        pages.push(Page { html: page::document(&path, &rendered.title, &rendered.body, source), path, source: source.clone() });
    }
    if specification.is_empty() {
        return Err(format!("{SPECIFICATION} has no headings"));
    }

    let made = Sources { declarations: &declarations, limits: &limits, tables: &tables, specification: &specification };
    for area in AREAS {
        let source = area.files.join(", ");
        pages.push(Page { path: area.page.to_owned(), html: page::document(area.page, area.title, &made.area_page(area), &source), source });
    }
    let settings_source = format!("{TABLES_FILE}, {SETTINGS_FILE}");
    pages.push(Page {
        path: SETTINGS_PAGE.to_owned(),
        html: page::document(SETTINGS_PAGE, "Sound settings by device", &made.settings_page(), &settings_source),
        source: settings_source,
    });
    pages.push(Page {
        path: "index.html".into(),
        html: page::document("index.html", "NeoTeletext documentation", &index(&sources, &titles), "docs-build"),
        source: "index.html".into(),
    });

    let mut findings = check::entries(&declarations, &kinds, &pages);
    findings.extend(check::names(&declarations, &texts));
    findings.extend(check::links(&pages, &protocol_ids, root));
    findings.sort_by(|first, second| (first.kind, &first.file, first.line, &first.detail).cmp(&(second.kind, &second.file, second.line, &second.detail)));
    Ok(Built { pages, findings })
}

/// A group of the index: its heading, and which sources belong to it.
type Group<'a> = (&'a str, &'a dyn Fn(&str) -> bool);

/// The index page: every page of the set, by kind.
fn index(sources: &[String], titles: &BTreeMap<String, String>) -> String {
    let mut out = String::from(
        "<h1>NeoTeletext documentation</h1>\n<p>One set of pages, built from neoteletext-common's sources by its documentation build: the protocol, generated from rdm's documentation items; the scripting interface's specification and the reference generated from its schemas and declarations; and the guides and documents, written in Markdown.</p>\n<h2>The protocol</h2>\n<ul><li><a href=\"PROTOCOL.html\">The NeoTeletext protocol and system</a> (<code>PROTOCOL.html</code>)</li></ul>\n<h2>The scripting interface</h2>\n<ul>\n",
    );
    let item = |out: &mut String, source: &str| {
        let title = titles.get(source).map_or(source, String::as_str);
        let _ = writeln!(
            out,
            "<li><a href=\"{}\">{}</a> (<code>{}</code>)</li>",
            page::escape(&markdown::page_of(source)),
            page::escape(title),
            page::escape(source)
        );
    };
    item(&mut out, SPECIFICATION);
    for (path, title) in check::reference_pages() {
        let _ = writeln!(out, "<li><a href=\"{path}\">Reference: {}</a></li>", page::escape(title));
    }
    out.push_str("</ul>\n");
    let groups: [Group<'_>; 4] = [
        ("Guides", &|source| source.starts_with("guides/")),
        ("Quick references", &|source| source.starts_with("docs/quick-reference/")),
        ("Sound", &|source| source.starts_with("docs/audio/")),
        ("Other documents", &|source| source.starts_with("docs/") && source.matches('/').count() == 1 && source != SPECIFICATION),
    ];
    for (heading, belongs) in groups {
        let _ = writeln!(out, "<h2>{heading}</h2>\n<ul>");
        for source in sources.iter().filter(|source| belongs(source)) {
            item(&mut out, source);
        }
        out.push_str("</ul>\n");
    }
    out
}

/// The known findings' keys, from the list's lines that are not comments.
fn known(root: &Path) -> Result<BTreeSet<String>, String> {
    Ok(read(root, KNOWN_FILE)?.lines().filter(|line| !line.is_empty() && !line.starts_with('#')).map(str::to_owned).collect())
}

/// Prints the findings against the known list; whether the check passes.
fn judge(findings: &[Finding], known: &BTreeSet<String>) -> bool {
    let found: BTreeSet<String> = findings.iter().map(Finding::key).collect();
    let new: Vec<&Finding> = findings.iter().filter(|finding| !known.contains(&finding.key())).collect();
    let gone: Vec<&String> = known.difference(&found).collect();
    let by_kind = |kind: &str| findings.iter().filter(|finding| finding.kind == kind).count();
    println!(
        "docs-build: {} findings ({} entries missing, {} undeclared names, {} broken links), {} of them known in {KNOWN_FILE}",
        findings.len(),
        by_kind("entry"),
        by_kind("name"),
        by_kind("link") + by_kind("script"),
        findings.len() - new.len()
    );
    for finding in new.iter().take(MOST_SHOWN) {
        let line = if finding.line > 0 { format!(":{}", finding.line) } else { String::new() };
        println!("NEW: {}{line}: {}", finding.file, finding.message);
    }
    if new.len() > MOST_SHOWN {
        println!("NEW: and {} more", new.len() - MOST_SHOWN);
    }
    for key in &gone {
        println!("GONE: {} (no longer found: remove the line from {KNOWN_FILE})", key.replace('\t', " "));
    }
    new.is_empty() && gone.is_empty()
}

/// Writes the pages, the style sheet, `PROTOCOL.html` and every repository
/// file the pages link to into `out`, which is emptied first.
fn write(root: &Path, out: &Path, pages: &[Page]) -> Result<(), String> {
    let shown = out.display();
    if out.exists() {
        std::fs::remove_dir_all(out).map_err(|error| format!("{shown}: {error}"))?;
    }
    let mut files: Vec<(String, Vec<u8>)> = pages.iter().map(|page| (page.path.clone(), page.html.clone().into_bytes())).collect();
    files.push((page::STYLE_FILE.into(), page::STYLE.as_bytes().to_vec()));
    for path in std::iter::once(PROTOCOL.to_owned()).chain(check::linked_files(pages, root)) {
        files.push((path.clone(), std::fs::read(root.join(&path)).map_err(|error| format!("{path}: {error}"))?));
    }
    for (path, bytes) in files {
        let target = out.join(&path);
        if let Some(folder) = target.parent() {
            std::fs::create_dir_all(folder).map_err(|error| format!("{}: {error}", folder.display()))?;
        }
        std::fs::write(&target, bytes).map_err(|error| format!("{}: {error}", target.display()))?;
    }
    println!("docs-build: {} pages written to {shown}", pages.len());
    Ok(())
}

fn run(arguments: &[String]) -> Result<bool, String> {
    let root = PathBuf::from(".");
    if !root.join(SPECIFICATION).is_file() {
        return Err(format!("run docs-build in neoteletext-common's root: there is no {SPECIFICATION} here"));
    }
    let usage = "usage: docs-build check | build OUT | report | members [--json]";
    match arguments {
        [command] if command == "check" => {
            let built = build(&root)?;
            Ok(judge(&built.findings, &known(&root)?))
        }
        [command, out] if command == "build" => {
            let built = build(&root)?;
            let passed = judge(&built.findings, &known(&root)?);
            write(&root, Path::new(out), &built.pages)?;
            Ok(passed)
        }
        [command] if command == "report" => {
            let built = build(&root)?;
            println!("# The findings of docs-build known when its check was made, each a document to correct (rdm DEC-8012 item 5).");
            println!("# One a line: KIND, FILE and WHAT, separated by tabs. The check fails on a finding not listed here and on a");
            println!("# line here that is no longer found; remove a line when its document is corrected. Write the list again only");
            println!("# with `docs-build report`, and read what it adds.");
            let keys: BTreeSet<String> = built.findings.iter().map(Finding::key).collect();
            for key in keys {
                println!("{key}");
            }
            for finding in &built.findings {
                let line = if finding.line > 0 { format!(":{}", finding.line) } else { String::new() };
                eprintln!("{}{line}: {}", finding.file, finding.message);
            }
            Ok(true)
        }
        [command] if command == "members" => {
            for declared in members::declared(&read_declarations(&root)?, &read_limits(&root)?) {
                println!("{}\t{}", declared.area, declared.id);
            }
            Ok(true)
        }
        [command, option] if command == "members" && option == "--json" => {
            println!("{}", members::conformance_json(&read_declarations(&root)?, &read_limits(&root)?));
            Ok(true)
        }
        _ => Err(usage.into()),
    }
}

fn main() -> ExitCode {
    let arguments: Vec<String> = std::env::args().skip(1).collect();
    match run(&arguments) {
        Ok(true) => ExitCode::SUCCESS,
        Ok(false) => {
            eprintln!("docs-build: FAILED: the documentation disagrees with the code or its links; see above");
            ExitCode::FAILURE
        }
        Err(error) => {
            eprintln!("docs-build: FAILED: {error}");
            ExitCode::FAILURE
        }
    }
}
