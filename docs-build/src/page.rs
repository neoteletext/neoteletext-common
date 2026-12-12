//! The frame every page shares: the document, the navigation bar and the
//! style sheet, as static HTML and CSS with no script (DEC-8010).

use std::fmt::Write as _;

/// The output's style sheet, written beside the index.
pub const STYLE_FILE: &str = "style.css";

/// The style sheet: plain and readable, with no web font, image or script.
pub const STYLE: &str = r"/* NeoTeletext's documentation, as docs-build writes it (DEC-8010). */
:root { color-scheme: light dark; --rule: #8884; --code: #8881; --accent: #0a58ca; }
@media (prefers-color-scheme: dark) { :root { --accent: #6ea8fe; } }
body { margin: 0; font: 16px/1.55 system-ui, sans-serif; }
nav { position: sticky; top: 0; padding: 0.5em 1em; border-bottom: 1px solid var(--rule); background: Canvas; font-size: 0.9em; }
nav a { margin-right: 1em; white-space: nowrap; }
main { max-width: 60em; margin: 0 auto; padding: 1em 1.5em 3em; }
footer { max-width: 60em; margin: 0 auto; padding: 1em 1.5em; border-top: 1px solid var(--rule); font-size: 0.85em; }
a { color: var(--accent); }
h1, h2, h3, h4 { line-height: 1.25; }
h3, h4 { margin-top: 1.6em; }
code, pre { font-family: ui-monospace, monospace; font-size: 0.9em; }
code { background: var(--code); padding: 0 0.2em; border-radius: 3px; }
pre { background: var(--code); padding: 0.75em; overflow-x: auto; border-radius: 4px; }
pre code { background: none; padding: 0; }
table { border-collapse: collapse; margin: 1em 0; display: block; overflow-x: auto; }
th, td { border: 1px solid var(--rule); padding: 0.3em 0.6em; vertical-align: top; text-align: left; }
blockquote { margin-left: 0; padding-left: 1em; border-left: 3px solid var(--rule); }
.entry { border-top: 1px solid var(--rule); }
.entry dl { margin: 0.5em 0; }
.entry dt { font-weight: 600; }
.entry dd { margin: 0 0 0.4em 1.5em; }
.see { font-size: 0.9em; }
";

/// Escapes text for HTML's text and attribute values.
#[must_use]
pub fn escape(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    for character in text.chars() {
        match character {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            '\'' => out.push_str("&#39;"),
            other => out.push(other),
        }
    }
    out
}

/// The path from the page at `page` (a path from the output's root) back to
/// the root: `""` at the root, `"../"` one folder down.
#[must_use]
pub fn to_root(page: &str) -> String {
    "../".repeat(page.matches('/').count())
}

/// One link of the navigation bar: its text and its path from the root.
pub struct NavLink {
    /// What the link says.
    pub text: &'static str,
    /// Where it goes, from the output's root.
    pub path: &'static str,
}

/// The navigation bar's links, the same on every page.
pub const NAV: &[NavLink] = &[
    NavLink { text: "Index", path: "index.html" },
    NavLink { text: "Scripting specification", path: "docs/script-api.html" },
    NavLink { text: "Common core", path: "reference/common.html" },
    NavLink { text: "Teletext", path: "reference/teletext.html" },
    NavLink { text: "ReGIS", path: "reference/regis.html" },
    NavLink { text: "NAPLPS", path: "reference/naplps.html" },
    NavLink { text: "Sound", path: "reference/sound.html" },
    NavLink { text: "Sound settings", path: "reference/sound-settings.html" },
    NavLink { text: "Protocol", path: "PROTOCOL.html" },
];

/// A whole page at `page`, titled `title`, around `body`, naming `source`,
/// the file it was made from.
#[must_use]
pub fn document(page: &str, title: &str, body: &str, source: &str) -> String {
    let root = to_root(page);
    let mut out = String::new();
    let _ = write!(
        out,
        "<!DOCTYPE html>\n<html lang=\"en-GB\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<title>{} - NeoTeletext documentation</title>\n<link rel=\"stylesheet\" href=\"{root}{STYLE_FILE}\">\n</head>\n<body>\n<nav>",
        escape(title)
    );
    for link in NAV {
        let _ = write!(out, "<a href=\"{root}{}\">{}</a>", link.path, escape(link.text));
    }
    let _ = write!(
        out,
        "</nav>\n<main>\n{body}</main>\n<footer>Made from <code>{}</code> of neoteletext-common by its documentation build (<code>docs-build</code>); edit the source, not this page.</footer>\n</body>\n</html>\n",
        escape(source)
    );
    out
}

/// The anchor GitHub gives a heading of this text, which Markdown links in
/// the repository already use: lower case, letters, digits, hyphens and
/// underscores kept, each space a hyphen, everything else left out.
#[must_use]
pub fn slug(text: &str) -> String {
    text.chars()
        .filter_map(|character| match character {
            ' ' => Some('-'),
            '-' | '_' => Some(character),
            _ if character.is_alphanumeric() => Some(character),
            _ => None,
        })
        .flat_map(char::to_lowercase)
        .collect()
}

/// Gives each heading of one page a unique anchor, as GitHub does: the
/// second heading of a slug gets `-1`, the third `-2`.
#[derive(Default)]
pub struct Slugs {
    seen: std::collections::BTreeMap<String, usize>,
}

impl Slugs {
    /// The anchor for the next heading with this text.
    pub fn next(&mut self, text: &str) -> String {
        let base = slug(text);
        let count = self.seen.entry(base.clone()).or_insert(0);
        let anchor = if *count == 0 { base } else { format!("{base}-{count}") };
        *count += 1;
        anchor
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn slugs_as_github_does() {
        assert_eq!(slug("3.5 Sound: one central model, each device"), "35-sound-one-central-model-each-device");
        assert_eq!(slug("The script API `nt`, version 3"), "the-script-api-nt-version-3");
        let mut slugs = Slugs::default();
        assert_eq!([slugs.next("Notes"), slugs.next("Notes"), slugs.next("Notes")], ["notes", "notes-1", "notes-2"]);
    }

    #[test]
    fn escapes_markup() {
        assert_eq!(escape("<a href=\"x\">'&'</a>"), "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
        assert_eq!(to_root("docs/audio/x.html"), "../../");
    }
}
