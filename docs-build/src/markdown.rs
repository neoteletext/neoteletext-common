//! A Markdown file to an HTML page, by pulldown-cmark (DEC-8012 item 4),
//! with the links rewritten for the set of pages: a link to another
//! Markdown file of the set goes to its page, each heading has the anchor
//! GitHub gives it (the anchors the repository's links already name), each
//! `DOC-n` in the text links to that item of `PROTOCOL.html`, and a code
//! span naming a member of `nt` links to its reference entry.

use pulldown_cmark::{CowStr, Event, LinkType, Options, Parser, Tag, TagEnd};

use crate::page::{Slugs, to_root};

/// The file `PROTOCOL.html` is, at the output's root as in the repository.
pub const PROTOCOL: &str = "PROTOCOL.html";

/// One heading of a page: its level, anchor, text and the code spans in it.
#[derive(Debug, Clone)]
pub struct Heading {
    /// 1 to 6.
    pub level: usize,
    /// Its anchor.
    pub anchor: String,
    /// Its text, code spans without their backticks.
    pub text: String,
    /// The text of each code span in it.
    pub code: Vec<String>,
}

/// A Markdown file made into a page's body.
pub struct Rendered {
    /// The first level-1 heading's text, or the file's name.
    pub title: String,
    /// The body's HTML.
    pub body: String,
    /// Every heading, in order.
    pub headings: Vec<Heading>,
}

/// The page a Markdown source becomes: `docs/x.md` is `docs/x.html`.
#[must_use]
pub fn page_of(source: &str) -> String {
    format!("{}.html", source.strip_suffix(".md").unwrap_or(source))
}

/// The path `relative`, written in the file at `from`, as a path from the
/// root, with `.` and `..` resolved; `None` if it climbs above the root.
#[must_use]
pub fn resolve(from: &str, relative: &str) -> Option<String> {
    let mut parts: Vec<&str> = from.split('/').collect();
    parts.pop();
    for part in relative.split('/') {
        match part {
            "" | "." => {}
            ".." => {
                parts.pop()?;
            }
            other => parts.push(other),
        }
    }
    Some(parts.join("/"))
}

/// Whether a link's destination leaves the set: a scheme such as
/// `https:` or `mailto:`.
#[must_use]
pub fn is_external(destination: &str) -> bool {
    let scheme_end = destination.find(':');
    let path_start = destination.find(['/', '#', '?']).unwrap_or(destination.len());
    scheme_end.is_some_and(|end| end < path_start && end > 0)
}

/// Whether `path` ends in the extension `extension`, in any case.
#[must_use]
pub fn has_extension(path: &str, extension: &str) -> bool {
    std::path::Path::new(path).extension().is_some_and(|given| given.eq_ignore_ascii_case(extension))
}

/// Splits a destination into its path and its fragment (without `#`).
#[must_use]
pub fn split_fragment(destination: &str) -> (&str, Option<&str>) {
    match destination.split_once('#') {
        Some((path, fragment)) => (path, Some(fragment)),
        None => (destination, None),
    }
}

/// The Markdown options the repository's files are written for: GitHub's
/// tables, strikethrough, task lists and footnotes.
fn options() -> Options {
    Options::ENABLE_TABLES | Options::ENABLE_STRIKETHROUGH | Options::ENABLE_TASKLISTS | Options::ENABLE_FOOTNOTES
}

/// Renders `text`, the Markdown file `source`. `sources` are every source of
/// the set; `reference` gives the reference page's path from the root and
/// anchor for an `nt` name, when it has an entry.
#[must_use]
pub fn render(source: &str, text: &str, sources: &[String], reference: &dyn Fn(&str) -> Option<String>) -> Rendered {
    let page = page_of(source);
    let root = to_root(&page);
    let mut events: Vec<Event<'_>> = Parser::new_ext(text, options()).collect();
    let headings = anchor_headings(&mut events);
    let mut out: Vec<Event<'_>> = Vec::with_capacity(events.len());
    let mut in_link = 0_usize;
    let mut in_code_block = false;
    for event in events {
        match event {
            Event::Start(Tag::Link { link_type, dest_url, title, id }) => {
                in_link += 1;
                let dest_url = CowStr::from(rewrite(source, &dest_url, sources));
                out.push(Event::Start(Tag::Link { link_type, dest_url, title, id }));
            }
            Event::End(TagEnd::Link) => {
                in_link = in_link.saturating_sub(1);
                out.push(Event::End(TagEnd::Link));
            }
            Event::Start(Tag::CodeBlock(kind)) => {
                in_code_block = true;
                out.push(Event::Start(Tag::CodeBlock(kind)));
            }
            Event::End(TagEnd::CodeBlock) => {
                in_code_block = false;
                out.push(Event::End(TagEnd::CodeBlock));
            }
            Event::Text(text) if in_link == 0 && !in_code_block && text.contains("DOC-") => link_items(&text, &root, &mut out),
            Event::Code(code) if in_link == 0 => match reference(code.trim_end_matches("()")) {
                Some(href) => {
                    out.push(link_start(format!("{root}{href}")));
                    out.push(Event::Code(code));
                    out.push(Event::End(TagEnd::Link));
                }
                None => out.push(Event::Code(code)),
            },
            other => out.push(other),
        }
    }
    let mut body = String::new();
    pulldown_cmark::html::push_html(&mut body, out.into_iter());
    let title = headings.iter().find(|heading| heading.level == 1).map_or_else(|| source.to_owned(), |heading| heading.text.clone());
    Rendered { title, body, headings }
}

fn link_start(destination: String) -> Event<'static> {
    Event::Start(Tag::Link { link_type: LinkType::Inline, dest_url: CowStr::from(destination), title: CowStr::from(""), id: CowStr::from("") })
}

/// Gives every heading of `events` its anchor, and returns the headings.
fn anchor_headings(events: &mut [Event<'_>]) -> Vec<Heading> {
    let mut slugs = Slugs::default();
    let mut headings = Vec::new();
    let mut open: Option<(usize, usize)> = None;
    let mut text = String::new();
    let mut code = Vec::new();
    for index in 0..events.len() {
        match events.get(index) {
            Some(Event::Start(Tag::Heading { level, .. })) => {
                open = Some((index, *level as usize));
                text.clear();
                code.clear();
            }
            Some(Event::Text(part)) if open.is_some() => text.push_str(part),
            Some(Event::Code(part)) if open.is_some() => {
                text.push_str(part);
                code.push(part.to_string());
            }
            Some(Event::End(TagEnd::Heading(_))) => {
                let Some((start, level)) = open.take() else { continue };
                let anchor = slugs.next(&text);
                if let Some(Event::Start(Tag::Heading { id, .. })) = events.get_mut(start) {
                    *id = Some(CowStr::from(anchor.clone()));
                }
                headings.push(Heading { level, anchor, text: text.trim().to_owned(), code: std::mem::take(&mut code) });
            }
            _ => {}
        }
    }
    headings
}

/// A link's destination as the page writes it: a Markdown file of the set
/// becomes its page; anything else is left as written, for the link check.
fn rewrite(source: &str, destination: &str, sources: &[String]) -> String {
    if is_external(destination) || destination.starts_with('#') {
        return destination.to_owned();
    }
    let (path, fragment) = split_fragment(destination);
    let Some(target) = resolve(source, path) else { return destination.to_owned() };
    if !sources.contains(&target) {
        return destination.to_owned();
    }
    let page = format!("{}.html", path.strip_suffix(".md").unwrap_or(path));
    match fragment {
        Some(fragment) => format!("{page}#{fragment}"),
        None => page,
    }
}

/// Where in `text` each `DOC-n` is: its byte range and number.
#[must_use]
pub fn items_in(text: &str) -> Vec<(usize, usize, &str)> {
    let mut found = Vec::new();
    let mut from = 0;
    while let Some(offset) = text.get(from..).and_then(|rest| rest.find("DOC-")) {
        let start = from + offset;
        let digits_start = start + "DOC-".len();
        let digits = text.get(digits_start..).map_or(0, |rest| rest.find(|character: char| !character.is_ascii_digit()).unwrap_or(rest.len()));
        let before = text.get(..start).and_then(|head| head.chars().next_back());
        let after = text.get(digits_start + digits..).and_then(|tail| tail.chars().next());
        let alone =
            !before.is_some_and(|character| character.is_alphanumeric() || character == '-' || character == '#') && !after.is_some_and(char::is_alphanumeric);
        if digits > 0 && alone {
            found.push((start, digits_start + digits, text.get(start..digits_start + digits).unwrap_or_default()));
        }
        from = digits_start + digits;
    }
    found
}

/// Writes `text` with each `DOC-n` in it a link to that item of the protocol.
fn link_items(text: &str, root: &str, out: &mut Vec<Event<'_>>) {
    let mut written = 0;
    for (start, end, item) in items_in(text) {
        if start > written {
            out.push(Event::Text(CowStr::from(text.get(written..start).unwrap_or_default().to_owned())));
        }
        out.push(link_start(format!("{root}{PROTOCOL}#{item}")));
        out.push(Event::Text(CowStr::from(item.to_owned())));
        out.push(Event::End(TagEnd::Link));
        written = end;
    }
    if written < text.len() {
        out.push(Event::Text(CowStr::from(text.get(written..).unwrap_or_default().to_owned())));
    }
}

#[cfg(test)]
#[allow(clippy::indexing_slicing, reason = "a test")]
mod tests {
    use super::*;

    #[test]
    fn rewrites_links_and_anchors_headings() {
        let sources = vec!["docs/a.md".to_owned(), "guides/b.md".to_owned()];
        let text = "# Title `x`\n\n## Notes\n\n## Notes\n\nSee [b](../guides/b.md#part), [c](c.md), [w](https://example.com/x.md), DOC-12 and `nt.one`.\n";
        let rendered = render("docs/a.md", text, &sources, &|name| (name == "nt.one").then(|| "reference/common.html#nt.one".to_owned()));
        assert_eq!(rendered.title, "Title x");
        assert_eq!(rendered.headings.iter().map(|heading| heading.anchor.as_str()).collect::<Vec<_>>(), ["title-x", "notes", "notes-1"]);
        assert!(rendered.body.contains("<h2 id=\"notes-1\">"), "{}", rendered.body);
        assert!(rendered.body.contains("href=\"../guides/b.html#part\""));
        assert!(rendered.body.contains("href=\"c.md\""));
        assert!(rendered.body.contains("href=\"https://example.com/x.md\""));
        assert!(rendered.body.contains("href=\"../PROTOCOL.html#DOC-12\""));
        assert!(rendered.body.contains("href=\"../reference/common.html#nt.one\"><code>nt.one</code>"));
    }

    #[test]
    fn finds_items_only_as_whole_names() {
        let found: Vec<&str> = items_in("DOC-1, xDOC-2, DOC-3a, #DOC-4 and (DOC-55).").into_iter().map(|(_, _, item)| item).collect();
        assert_eq!(found, ["DOC-1", "DOC-55"]);
        assert_eq!(resolve("docs/audio/x.md", "../../PROTOCOL.html"), Some("PROTOCOL.html".into()));
        assert_eq!(resolve("docs/x.md", "../../y.md"), None);
    }
}
