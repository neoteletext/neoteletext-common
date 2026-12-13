//! A reader of the script API's TypeScript declaration files: the ones
//! `api/tools/generate.mts` writes into `api/generated/` and the sound
//! API's hand-written `api/declarations/nt-audio.d.ts` (DEC-7834 items 2
//! and 3). It reads the forms those files use, top-level interfaces, type
//! aliases, `declare const`, `declare function` and `declare class`, with
//! the comment that documents each and each member's, and refuses any other
//! form rather than leaving it out.

use std::collections::{BTreeMap, BTreeSet};
use std::fmt::Write as _;

/// The deepest a type is followed through aliases, `extends` and wrappers
/// before the reader gives up on it: the declarations nest five deep.
const MAX_TYPE_DEPTH: usize = 24;

/// One declaration file.
#[derive(Debug)]
pub struct File {
    /// Its path from the repository's root.
    pub path: String,
    /// The comment at its head, its lines joined.
    pub header: String,
    /// What it declares, in its order.
    pub items: Vec<Item>,
}

/// One top-level declaration, or a section comment between them.
#[derive(Debug)]
pub struct Item {
    /// The declared name; the section's title for a section.
    pub name: String,
    /// Its type parameters as written, `<...>`, or nothing.
    pub generics: String,
    /// The comment that documents it, without its markers.
    pub doc: String,
    /// What it is.
    pub kind: ItemKind,
}

/// What a top-level declaration is.
#[derive(Debug)]
pub enum ItemKind {
    /// `interface Name extends ... { members }`, or `declare class`.
    Interface {
        /// Whether it was declared as a class.
        class: bool,
        /// What it extends, each as written.
        extends: Vec<String>,
        /// Its members, in its order.
        members: Vec<Member>,
    },
    /// `type Name = text;`.
    Alias(String),
    /// `declare const name: type;`.
    Const(String),
    /// `declare function name...;`, the text after the name.
    Function(String),
    /// A comment line `// ---- title` that heads a part of the file.
    Section,
}

/// One member of an interface or an object type.
#[derive(Clone, Debug)]
pub struct Member {
    /// Its name; `[...]` for an index or mapped signature, `()` for a call
    /// signature, `new` for a construct signature.
    pub name: String,
    /// What it is.
    pub kind: MemberKind,
    /// The comment that documents it.
    pub doc: String,
    /// The member as written, white space folded.
    pub text: String,
}

/// What a member is.
#[derive(Clone, Debug)]
pub enum MemberKind {
    /// A property and its type.
    Property(String),
    /// A method: its parameters, each as written.
    Method {
        /// Each parameter as written.
        parameters: Vec<String>,
    },
    /// An index or mapped signature: the type of what it gives.
    Index(String),
    /// A call or construct signature, as written.
    Call,
}

/// Why a declaration file could not be read.
#[derive(Debug)]
pub struct Error {
    /// The file.
    pub path: String,
    /// The line, from 1.
    pub line: usize,
    /// What was wrong.
    pub what: String,
}

impl std::fmt::Display for Error {
    fn fmt(&self, formatter: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(formatter, "{}:{}: {}", self.path, self.line, self.what)
    }
}

/// Every declaration file read, with an index of names.
#[derive(Debug, Default)]
pub struct Declarations {
    /// The files, in the order given.
    pub files: Vec<File>,
    /// Each interface's declarations, by file and item index: an interface
    /// may be declared in several files and is then merged.
    interfaces: BTreeMap<String, Vec<(usize, usize)>>,
    /// Each other declared name: the file and item that declares it first.
    others: BTreeMap<String, (usize, usize)>,
}

/// What a dotted name may continue with after a value of some type.
#[derive(Debug)]
pub enum Scope {
    /// The members, each with the interface that declares it, if one does.
    Known(Vec<(Option<String>, Member)>),
    /// Any name, each giving a value of this type (a record or mapped type).
    Any(String),
    /// A type the reader does not follow (a union, a primitive, a type
    /// parameter): nothing can be said of what follows.
    Unknown,
}

impl Declarations {
    /// Reads `files`, each a path and its text.
    ///
    /// # Errors
    /// The first form a file uses that this reader does not take.
    pub fn read(files: &[(String, String)]) -> Result<Declarations, Error> {
        let mut declarations = Declarations::default();
        for (path, text) in files {
            let file = read_file(path, text)?;
            let index = declarations.files.len();
            for (item_index, item) in file.items.iter().enumerate() {
                match item.kind {
                    ItemKind::Interface { .. } => declarations.interfaces.entry(item.name.clone()).or_default().push((index, item_index)),
                    ItemKind::Section => {}
                    _ => {
                        declarations.others.entry(item.name.clone()).or_insert((index, item_index));
                    }
                }
            }
            declarations.files.push(file);
        }
        Ok(declarations)
    }

    /// The file a name is first declared in, by index.
    #[must_use]
    pub fn file_of(&self, name: &str) -> Option<usize> {
        self.interfaces.get(name).and_then(|places| places.first()).or_else(|| self.others.get(name)).map(|(file, _)| *file)
    }

    /// The file whose declaration of the interface `interface` holds the
    /// member `member`, by index: a merged interface's members are spread
    /// over its files.
    #[must_use]
    pub fn member_file(&self, interface: &str, member: &str) -> Option<usize> {
        self.interfaces.get(interface)?.iter().find_map(|place| match self.item(*place) {
            Some(Item { kind: ItemKind::Interface { members, .. }, .. }) if members.iter().any(|candidate| candidate.name == member) => Some(place.0),
            _ => None,
        })
    }

    /// Whether `name` is a declared interface or class.
    #[must_use]
    pub fn is_interface(&self, name: &str) -> bool {
        self.interfaces.contains_key(name)
    }

    /// What the interface `name` extends, each as written, over all its
    /// declarations.
    #[must_use]
    pub fn bases(&self, name: &str) -> Vec<String> {
        let places = self.interfaces.get(name).map(Vec::as_slice).unwrap_or_default();
        places
            .iter()
            .filter_map(|place| match self.item(*place) {
                Some(Item { kind: ItemKind::Interface { extends, .. }, .. }) => Some(extends.clone()),
                _ => None,
            })
            .flatten()
            .collect()
    }

    /// The type a declared alias `name` stands for.
    #[must_use]
    pub fn alias(&self, name: &str) -> Option<&str> {
        match self.others.get(name).and_then(|place| self.item(*place)) {
            Some(Item { kind: ItemKind::Alias(aliased), .. }) => Some(aliased),
            _ => None,
        }
    }

    fn item(&self, (file, item): (usize, usize)) -> Option<&Item> {
        self.files.get(file).and_then(|file| file.items.get(item))
    }

    /// Every member of the interface `name`, its own and those of every
    /// interface it extends, each with the interface that declares it.
    #[must_use]
    pub fn interface_members(&self, name: &str) -> Vec<(Option<String>, Member)> {
        let mut out = Vec::new();
        let mut seen = BTreeSet::new();
        self.collect_members(name, &mut out, &mut seen, 0);
        out
    }

    fn collect_members(&self, name: &str, out: &mut Vec<(Option<String>, Member)>, seen: &mut BTreeSet<String>, depth: usize) {
        if depth > MAX_TYPE_DEPTH || !seen.insert(name.to_owned()) {
            return;
        }
        for place in self.interfaces.get(name).map(Vec::as_slice).unwrap_or_default() {
            if let Some(Item { kind: ItemKind::Interface { extends, members, .. }, .. }) = self.item(*place) {
                out.extend(members.iter().map(|member| (Some(name.to_owned()), member.clone())));
                for base in extends {
                    if let Some(base) = named_type(base) {
                        self.collect_members(&base, out, seen, depth + 1);
                    }
                }
            }
        }
    }

    /// What may follow a value of the type `text`.
    #[must_use]
    pub fn scope(&self, text: &str) -> Scope {
        self.scope_at(text, 0)
    }

    fn scope_at(&self, text: &str, depth: usize) -> Scope {
        if depth > MAX_TYPE_DEPTH {
            return Scope::Unknown;
        }
        let text = text.trim();
        let text = text.strip_prefix("readonly ").unwrap_or(text).trim();
        if text.starts_with('{') && text.ends_with('}') {
            let inner = text.get(1..text.len() - 1).unwrap_or_default();
            let Ok(members) = read_members(inner, "an object type", 0) else { return Scope::Unknown };
            if let [Member { kind: MemberKind::Index(given), .. }] = members.as_slice() {
                return Scope::Any(given.clone());
            }
            return Scope::Known(members.into_iter().map(|member| (None, member)).collect());
        }
        let Some((head, arguments)) = generic_parts(text) else { return Scope::Unknown };
        match (head, arguments.as_slice()) {
            ("Readonly" | "Partial" | "Required" | "Omit" | "Pick", [inner, ..]) => self.scope_at(inner, depth + 1),
            ("Record" | "ReadonlyMap" | "Map", [_, value]) => Scope::Any(value.clone()),
            _ if self.interfaces.contains_key(head) => Scope::Known(self.interface_members(head)),
            _ => match self.others.get(head).and_then(|place| self.item(*place)) {
                Some(Item { kind: ItemKind::Alias(aliased), .. }) => self.scope_at(aliased, depth + 1),
                _ => Scope::Unknown,
            },
        }
    }
}

/// The name of the type `text` names, without its arguments, when it is a
/// name: `Device<"synth7">` is `Device`; a wrapper is looked through.
#[must_use]
pub fn named_type(text: &str) -> Option<String> {
    let (head, arguments) = generic_parts(text.trim())?;
    match (head, arguments.as_slice()) {
        ("Readonly" | "Partial" | "Required" | "Omit" | "Pick", [inner, ..]) => named_type(inner),
        _ => Some(head.to_owned()),
    }
}

/// A type written as a name with optional arguments, split: `A<B, C>` is
/// `A` and `[B, C]`. Anything else is not.
pub(crate) fn generic_parts(text: &str) -> Option<(&str, Vec<String>)> {
    let end = text.find(|character: char| !(character.is_alphanumeric() || character == '_' || character == '$')).unwrap_or(text.len());
    let head = text.get(..end)?;
    if head.is_empty() || head.starts_with(|character: char| character.is_ascii_digit()) {
        return None;
    }
    let rest = text.get(end..)?.trim();
    if rest.is_empty() {
        return Some((head, Vec::new()));
    }
    let inner = rest.strip_prefix('<')?.strip_suffix('>')?;
    if scan(inner, 0, &[]) != inner.len() || closes_early(inner) {
        return None;
    }
    Some((head, split_top(inner, ',')))
}

/// Whether the arguments `inner` of `A<inner>` close before their end, as in
/// `A<B> | C<D>`, which is no one name.
fn closes_early(inner: &str) -> bool {
    let mut depth = 0_i32;
    let mut characters = inner.char_indices().peekable();
    while let Some((_, character)) = characters.next() {
        match character {
            '<' | '(' | '[' | '{' => depth += 1,
            '>' | ')' | ']' | '}' => {
                depth -= 1;
                if depth < 0 {
                    return true;
                }
            }
            '=' if characters.peek().map(|(_, next)| *next) == Some('>') => {
                characters.next();
            }
            '"' | '\'' | '`' => {
                for (_, inside) in characters.by_ref() {
                    if inside == character {
                        break;
                    }
                }
            }
            _ => {}
        }
    }
    false
}

/// Splits `text` at each `separator` outside brackets and quotes, each part
/// trimmed, empty parts left out.
#[must_use]
pub fn split_top(text: &str, separator: char) -> Vec<String> {
    let mut parts = Vec::new();
    let mut start = 0;
    loop {
        let end = scan(text, start, &[separator]);
        let part = text.get(start..end).unwrap_or_default().trim();
        if !part.is_empty() {
            parts.push(part.to_owned());
        }
        if end >= text.len() {
            return parts;
        }
        start = end + separator.len_utf8();
    }
}

/// The byte offset of the first character of `stops` in `text` from
/// `start`, outside brackets, quotes and comments; the text's length if
/// there is none. `=>` is an arrow, not a closing bracket.
pub(crate) fn scan(text: &str, start: usize, stops: &[char]) -> usize {
    let bytes = text.as_bytes();
    let mut depth = 0_usize;
    let mut at = start;
    while let Some(&byte) = bytes.get(at) {
        let character = char::from(byte);
        if depth == 0 && stops.contains(&character) {
            return at;
        }
        match byte {
            b'(' | b'[' | b'{' | b'<' => depth += 1,
            b')' | b']' | b'}' | b'>' => depth = depth.saturating_sub(1),
            b'=' if bytes.get(at + 1) == Some(&b'>') => at += 1,
            b'"' | b'\'' | b'`' => {
                at += 1;
                while let Some(&inside) = bytes.get(at) {
                    if inside == b'\\' {
                        at += 1;
                    } else if inside == byte {
                        break;
                    }
                    at += 1;
                }
            }
            b'/' if bytes.get(at + 1) == Some(&b'/') => {
                while bytes.get(at).is_some_and(|&inside| inside != b'\n') {
                    at += 1;
                }
                continue;
            }
            b'/' if bytes.get(at + 1) == Some(&b'*') => {
                at += 2;
                while bytes.get(at).is_some() && !(bytes.get(at) == Some(&b'*') && bytes.get(at + 1) == Some(&b'/')) {
                    at += 1;
                }
                at += 1;
            }
            _ => {}
        }
        at += 1;
    }
    text.len()
}

/// The line, from 1, of byte `offset` of `text`.
fn line_of(text: &str, offset: usize) -> usize {
    text.get(..offset).unwrap_or(text).matches('\n').count() + 1
}

/// A comment `/** ... */`'s text, its markers and leading stars removed,
/// its lines joined with single spaces except where a line begins a list
/// item, which keeps its own line.
fn doc_text(comment: &str) -> String {
    let inner = comment.trim_start_matches("/**").trim_end_matches("*/");
    let mut out = String::new();
    for line in inner.lines() {
        let line = line.trim().trim_start_matches('*').trim();
        if line.is_empty() {
            continue;
        }
        if !out.is_empty() {
            out.push(if line.starts_with("- ") { '\n' } else { ' ' });
        }
        out.push_str(line);
    }
    out
}

/// White space folded to single spaces.
#[must_use]
pub fn fold(text: &str) -> String {
    text.split_whitespace().collect::<Vec<_>>().join(" ")
}

fn identifier_end(text: &str) -> usize {
    text.find(|character: char| !(character.is_alphanumeric() || character == '_' || character == '$')).unwrap_or(text.len())
}

/// Reads one file's top-level declarations.
fn read_file(path: &str, text: &str) -> Result<File, Error> {
    let error = |offset: usize, what: String| Error { path: path.to_owned(), line: line_of(text, offset), what };
    let mut file = File { path: path.to_owned(), header: String::new(), items: Vec::new() };
    let mut at = 0;
    let mut doc = String::new();
    let mut in_header = true;
    while at < text.len() {
        let rest = text.get(at..).unwrap_or_default();
        let trimmed = rest.trim_start();
        at += rest.len() - trimmed.len();
        if trimmed.is_empty() {
            break;
        }
        if trimmed.starts_with("/**") {
            let end = trimmed.find("*/").ok_or_else(|| error(at, "a comment that does not end".into()))? + 2;
            doc = doc_text(trimmed.get(..end).unwrap_or_default());
            at += end;
            continue;
        }
        if let Some(comment) = trimmed.strip_prefix("//") {
            let line = comment.split('\n').next().unwrap_or_default();
            at += 2 + line.len();
            let line = line.trim();
            if let Some(title) = line.strip_prefix("---") {
                in_header = false;
                let title = title.trim_start_matches('-').trim();
                file.items.push(Item { name: title.to_owned(), generics: String::new(), doc: String::new(), kind: ItemKind::Section });
            } else if in_header {
                // A blank comment line ends a paragraph; the others join.
                if line.is_empty() {
                    file.header.push('\n');
                } else {
                    if !file.header.is_empty() && !file.header.ends_with('\n') {
                        file.header.push(' ');
                    }
                    file.header.push_str(line);
                }
            }
            continue;
        }
        in_header = false;
        let statement_end = statement_end(trimmed).ok_or_else(|| error(at, "a declaration that does not end".into()))?;
        let statement = trimmed.get(..statement_end).unwrap_or_default();
        let item = read_statement(statement, &std::mem::take(&mut doc)).map_err(|what| error(at, what))?;
        file.items.push(item);
        at += statement_end;
    }
    Ok(file)
}

/// Where the top-level statement at the start of `text` ends: after its
/// body's closing brace, or after its semicolon.
fn statement_end(text: &str) -> Option<usize> {
    let is_block = text.starts_with("interface ") || text.starts_with("declare class ");
    if is_block {
        let open = scan(text, 0, &['{']);
        let close = scan(text, open + 1, &['}']);
        (close < text.len()).then_some(close + 1)
    } else {
        let end = scan(text, 0, &[';']);
        (end < text.len()).then_some(end + 1)
    }
}

/// Reads one top-level statement.
fn read_statement(statement: &str, doc: &str) -> Result<Item, String> {
    let item = |name: &str, generics: &str, kind| Item { name: name.to_owned(), generics: generics.to_owned(), doc: doc.to_owned(), kind };
    let (keyword, rest) = if let Some(rest) = statement.strip_prefix("interface ") {
        ("interface", rest)
    } else if let Some(rest) = statement.strip_prefix("declare class ") {
        ("class", rest)
    } else if let Some(rest) = statement.strip_prefix("type ") {
        ("type", rest)
    } else if let Some(rest) = statement.strip_prefix("declare const ") {
        ("const", rest)
    } else if let Some(rest) = statement.strip_prefix("declare function ") {
        ("function", rest)
    } else {
        return Err(format!("a declaration this reader does not take: {}", fold(statement).chars().take(60).collect::<String>()));
    };
    let name_end = identifier_end(rest);
    let name = rest.get(..name_end).unwrap_or_default();
    if name.is_empty() {
        return Err(format!("a {keyword} without a name"));
    }
    let mut rest = rest.get(name_end..).unwrap_or_default().trim_start();
    let mut generics = "";
    if keyword != "function" && rest.starts_with('<') {
        let end = scan(rest, 1, &['>']);
        generics = rest.get(..=end).unwrap_or_default();
        rest = rest.get(end + 1..).unwrap_or_default().trim_start();
    }
    match keyword {
        "interface" | "class" => {
            let open = scan(rest, 0, &['{']);
            let head = rest.get(..open).unwrap_or_default().trim();
            let extends = match head.strip_prefix("extends ") {
                Some(list) => split_top(list, ','),
                None if head.is_empty() => Vec::new(),
                None => return Err(format!("{name}: a heading this reader does not take: {head}")),
            };
            let body = rest.get(open + 1..rest.len().saturating_sub(1)).unwrap_or_default();
            let members = read_members(body, name, 0)?;
            Ok(item(name, generics, ItemKind::Interface { class: keyword == "class", extends, members }))
        }
        "type" => {
            let text = rest.strip_prefix('=').ok_or_else(|| format!("type {name} without ="))?.trim().trim_end_matches(';').trim();
            Ok(item(name, generics, ItemKind::Alias(text.to_owned())))
        }
        "const" => {
            let text = rest.strip_prefix(':').ok_or_else(|| format!("const {name} without a type"))?.trim().trim_end_matches(';').trim();
            Ok(item(name, generics, ItemKind::Const(text.to_owned())))
        }
        _ => Ok(item(name, generics, ItemKind::Function(fold(rest.trim_end_matches(';'))))),
    }
}

/// Reads the members of an interface's or object type's body.
fn read_members(body: &str, owner: &str, depth: usize) -> Result<Vec<Member>, String> {
    let mut members = Vec::new();
    let mut at = 0;
    let mut doc = String::new();
    if depth > MAX_TYPE_DEPTH {
        return Err(format!("{owner}: nested too deep"));
    }
    while at < body.len() {
        let rest = body.get(at..).unwrap_or_default();
        let trimmed = rest.trim_start();
        at += rest.len() - trimmed.len();
        if trimmed.is_empty() {
            break;
        }
        if trimmed.starts_with("/**") {
            let end = trimmed.find("*/").ok_or_else(|| format!("{owner}: a comment that does not end"))? + 2;
            doc = doc_text(trimmed.get(..end).unwrap_or_default());
            at += end;
            continue;
        }
        if trimmed.starts_with("//") {
            at += trimmed.find('\n').unwrap_or(trimmed.len());
            continue;
        }
        let end = scan(trimmed, 0, &[';', ',']);
        let text = trimmed.get(..end).unwrap_or_default();
        members.push(read_member(text, &std::mem::take(&mut doc), owner)?);
        at += (end + 1).min(trimmed.len());
    }
    Ok(members)
}

/// Reads one member as written.
fn read_member(text: &str, doc: &str, owner: &str) -> Result<Member, String> {
    let folded = fold(text);
    let rest = folded.strip_prefix("readonly ").unwrap_or(&folded);
    let member = |name: String, kind| Member { name, kind, doc: doc.to_owned(), text: folded.clone() };
    if rest.starts_with('[') {
        let close = scan(rest, 1, &[']']);
        let given = rest.get(close + 1..).unwrap_or_default().trim_start_matches(['?', '-']).trim();
        let given = given.strip_prefix(':').ok_or_else(|| format!("{owner}: an index signature without a type: {folded}"))?.trim();
        return Ok(member("[...]".into(), MemberKind::Index(given.to_owned())));
    }
    if rest.starts_with('(') || rest.starts_with('<') {
        return Ok(member("()".into(), MemberKind::Call));
    }
    if rest.starts_with("new ") || rest.starts_with("new(") {
        return Ok(member("new".into(), MemberKind::Call));
    }
    let (name, after) = if let Some(quoted) = rest.strip_prefix('"') {
        let close = quoted.find('"').ok_or_else(|| format!("{owner}: a quoted name that does not end: {folded}"))?;
        (quoted.get(..close).unwrap_or_default().to_owned(), quoted.get(close + 1..).unwrap_or_default())
    } else {
        let end = identifier_end(rest);
        (rest.get(..end).unwrap_or_default().to_owned(), rest.get(end..).unwrap_or_default())
    };
    if name.is_empty() {
        return Err(format!("{owner}: a member this reader does not take: {folded}"));
    }
    let after = after.trim_start();
    let after = after.strip_prefix('?').unwrap_or(after).trim_start();
    if let Some(given) = after.strip_prefix(':') {
        return Ok(member(name, MemberKind::Property(given.trim().to_owned())));
    }
    let after = if after.starts_with('<') { after.get(scan(after, 1, &['>']) + 1..).unwrap_or_default().trim_start() } else { after };
    if after.starts_with('(') {
        let close = scan(after, 1, &[')']);
        let parameters = split_top(after.get(1..close).unwrap_or_default(), ',');
        return Ok(member(name, MemberKind::Method { parameters }));
    }
    Err(format!("{owner}.{name}: a member this reader does not take: {folded}"))
}

/// Writes `text`, a type or signature, with every name `link` gives a link
/// for wrapped by it, and the rest escaped.
pub fn linked(text: &str, link: &dyn Fn(&str) -> Option<String>) -> String {
    let mut out = String::new();
    let mut rest = text;
    while !rest.is_empty() {
        let start = rest.find(|character: char| character.is_alphabetic() || character == '_' || character == '"' || character == '`');
        let Some(start) = start else {
            out.push_str(&crate::page::escape(rest));
            break;
        };
        out.push_str(&crate::page::escape(rest.get(..start).unwrap_or_default()));
        rest = rest.get(start..).unwrap_or_default();
        if let Some(quote) = rest.chars().next().filter(|first| *first == '"' || *first == '`') {
            let close = rest.get(1..).and_then(|inner| inner.find(quote)).map_or(rest.len(), |close| close + 2);
            out.push_str(&crate::page::escape(rest.get(..close).unwrap_or(rest)));
            rest = rest.get(close..).unwrap_or_default();
            continue;
        }
        let end = identifier_end(rest);
        let word = rest.get(..end).unwrap_or_default();
        match link(word) {
            Some(href) => {
                let _ = write!(out, "<a href=\"{}\">{}</a>", crate::page::escape(&href), crate::page::escape(word));
            }
            None => out.push_str(&crate::page::escape(word)),
        }
        rest = rest.get(end..).unwrap_or_default();
    }
    out
}

#[cfg(test)]
#[allow(clippy::unwrap_used, clippy::indexing_slicing, clippy::panic, reason = "a test")]
mod tests {
    use super::*;

    const SOURCE: &str = r#"// The head.
// Its second line.

/** A thing. */
interface Thing<K extends string = "a"> extends Base<{ readonly x: K }>, Other {
  /** Its name (section 1). */
  readonly name: string;
  size?: number;
  move(x: number, options?: { readonly at?: number; readonly by?: string }): void;
  on<E extends keyof Map>(type: E, listener: (event: Map[E]) => void): Listener;
  readonly keys: { down(name: string): boolean; pressed(name: string): boolean };
}

// ---------------------------------------------------------------- signatures: more

interface Base<T> {
  base(): T;
}
type Alias = Readonly<Record<string, Thing>>;
declare const nt: Thing;
declare function f(x: number): number;
declare class C {
  constructor(url: string);
  close(): void;
}
"#;

    fn read_source() -> Declarations {
        Declarations::read(&[("x.d.ts".into(), SOURCE.into())]).unwrap()
    }

    #[test]
    fn reads_every_form() {
        let declarations = read_source();
        let file = &declarations.files[0];
        assert_eq!(file.header, "The head. Its second line.");
        let names: Vec<&str> = file.items.iter().map(|item| item.name.as_str()).collect();
        assert_eq!(names, ["Thing", "signatures: more", "Base", "Alias", "nt", "f", "C"]);
        let ItemKind::Interface { extends, members, .. } = &file.items[0].kind else { panic!() };
        assert_eq!(extends, &["Base<{ readonly x: K }>", "Other"]);
        let names: Vec<&str> = members.iter().map(|member| member.name.as_str()).collect();
        assert_eq!(names, ["name", "size", "move", "on", "keys"]);
        assert_eq!(members[0].doc, "Its name (section 1).");
        let MemberKind::Method { parameters } = &members[2].kind else { panic!() };
        assert_eq!(parameters, &["x: number", "options?: { readonly at?: number; readonly by?: string }"]);
    }

    #[test]
    fn follows_members_through_types() {
        let declarations = read_source();
        let names = |scope: Scope| match scope {
            Scope::Known(members) => members.into_iter().map(|(_, member)| member.name).collect::<Vec<_>>(),
            other => panic!("{other:?}"),
        };
        assert!(names(declarations.scope("Thing")).contains(&"base".to_owned()));
        assert_eq!(names(declarations.scope("{ down(name: string): boolean; pressed(name: string): boolean }")), ["down", "pressed"]);
        assert!(matches!(declarations.scope("Alias"), Scope::Any(given) if given == "Thing"));
        assert!(matches!(declarations.scope("Thing | Base<number>"), Scope::Unknown));
    }

    #[test]
    fn refuses_a_form_it_does_not_take() {
        assert!(Declarations::read(&[("x.d.ts".into(), "enum E { A }\n".into())]).is_err());
        assert!(Declarations::read(&[("x.d.ts".into(), "interface I { get x(): number; }\n".into())]).is_err());
    }
}
