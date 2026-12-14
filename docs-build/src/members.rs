//! Every member of the script API a script can reach, as the conformance
//! suite's coverage counts it (`api/tools/conformance.mts`, REQ-8058 part 2)
//! and as its per-area table groups it: one reading of the declarations, the
//! reference's own, so that the tests are measured against what the
//! documentation says is there.
//!
//! A member is named by the interface that declares it, as the declarations
//! write it, so that a check names the same member wherever it reached it:
//! - a member of an interface or class: `Nt.log`, `TeletextPagePlane.put`,
//!   `EventSource.close`;
//! - a member of an object type written in place, after the member whose
//!   type (or whose call's result) it is: `Nt.page.number`;
//! - an event, as a member of the event map a listening call ranges over,
//!   and its fields: `NtEventMap.keydown`, `SoundEventMap.cue.channel`;
//! - a declared function or constant: `global.fetch`, `global.regis`;
//! - an entry of a renderer's limits card: `TeletextLimits.maxSprites`.
//!
//! What is reached: `nt`'s members and the declared globals, then every
//! interface a property's type or a call's result names, the event maps
//! listening calls range over, and the hand-written interfaces a call takes
//! (its options: `ClockOptions.tempo`). The schema types a script only
//! passes in (drawings, instructions, triplets) are exercised through the
//! calls that take them and are not listed one field at a time; nor are the
//! sound devices' settings, which `nt-audio-settings.d.ts` declares from the
//! instruments' tables and the generated kind pages check one by one.

use std::collections::{BTreeMap, BTreeSet};
use std::fmt::Write as _;

use crate::dts::{self, Declarations, ItemKind, Member, MemberKind, Scope};
use crate::json::Value;
use crate::reference::{AREAS, SETTINGS_FILE};

/// How deep a type is followed through aliases, unions, wrappers and
/// indexes before the walk gives up on it: the declarations nest five deep.
const MAX_RESOLVE_DEPTH: usize = 24;
/// How deep objects are followed from a path: a device's part's settings.
const MAX_WALK_DEPTH: usize = 8;
/// The calls whose first argument names an event.
const LISTENING_CALLS: [&str; 2] = ["on", "addEventListener"];
/// Interfaces the declarations add to a standard global a script holds
/// without any call: every error's `detail` (script-api.md section 3.8).
const AUGMENTED_GLOBALS: [&str; 1] = ["Error"];

/// One thing a script can reach.
#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord)]
pub struct Declared {
    /// The area its coverage is counted in: `common`, `page`, `shared`,
    /// `text`, `ui`, `events`, `teletext`, `regis`, `naplps`, `sound`, `web`
    /// or `limits`.
    pub area: &'static str,
    /// How a test names it.
    pub id: String,
}

/// What a type leads to that has members of its own.
enum Target {
    /// A declared interface or class, by name.
    Interface(String),
    /// An object type written in place, with its members.
    Inline(Vec<(Option<String>, Member)>),
}

/// The area a member of `nt` opens, by its name: everything reached
/// through it is counted there.
fn area_of_member(name: &str) -> &'static str {
    match name {
        "teletext" => "teletext",
        "regis" => "regis",
        "naplps" => "naplps",
        "sound" => "sound",
        "ui" => "ui",
        "page" => "page",
        "shared" => "shared",
        "text" => "text",
        _ => "common",
    }
}

/// Whether a section of a generated declaration file holds hand-written
/// signatures (`// ---- signatures: ...`), not types generated from schemas.
fn is_signatures_section(title: &str) -> bool {
    title.starts_with("signatures")
}

struct Walker<'a> {
    declarations: &'a Declarations,
    /// The interfaces written by hand: those of the signatures' sections and
    /// of the sound API's declaration file. A call's options are reached
    /// only through these.
    hand_written: BTreeSet<String>,
    /// The aliases written by hand. An alias generated from a schema (a
    /// union of the drawings, triplets or commands a call returns, which a
    /// script passes on) is not followed into its variants.
    hand_written_aliases: BTreeSet<String>,
    /// Interfaces whose members are listed already.
    seen: BTreeSet<String>,
    ids: BTreeSet<String>,
    out: Vec<Declared>,
}

impl<'a> Walker<'a> {
    fn new(declarations: &'a Declarations) -> Walker<'a> {
        let sound_files: Vec<&str> = AREAS.iter().filter(|area| area.root.0 == "nt.sound").flat_map(|area| area.files.iter().copied()).collect();
        let mut hand_written = BTreeSet::new();
        let mut hand_written_aliases = BTreeSet::new();
        for file in &declarations.files {
            let mut in_signatures = sound_files.contains(&file.path.as_str());
            for item in &file.items {
                match &item.kind {
                    ItemKind::Section => in_signatures = in_signatures || is_signatures_section(&item.name),
                    ItemKind::Interface { .. } if in_signatures => {
                        hand_written.insert(item.name.clone());
                    }
                    ItemKind::Alias(_) if in_signatures => {
                        hand_written_aliases.insert(item.name.clone());
                    }
                    _ => {}
                }
            }
        }
        Walker { declarations, hand_written, hand_written_aliases, seen: BTreeSet::new(), ids: BTreeSet::new(), out: Vec::new() }
    }

    /// Whether `name` is declared in the sound settings' file, which the
    /// generated kind pages cover setting by setting.
    fn is_settings(&self, name: &str) -> bool {
        self.declarations.file_of(name).and_then(|file| self.declarations.files.get(file)).is_some_and(|file| file.path == SETTINGS_FILE)
    }

    fn push(&mut self, area: &'static str, id: String) {
        if self.ids.insert(id.clone()) {
            self.out.push(Declared { area, id });
        }
    }

    /// The interfaces and object types `text` leads to.
    fn resolve(&self, text: &str, depth: usize) -> Vec<Target> {
        if depth > MAX_RESOLVE_DEPTH {
            return Vec::new();
        }
        let text = text.trim();
        let text = text.strip_prefix("readonly ").unwrap_or(text).trim();
        if is_function_type(text) {
            return Vec::new();
        }
        let parts = dts::split_top(text, '|');
        if parts.len() > 1 {
            return parts.iter().flat_map(|part| self.resolve(part, depth + 1)).collect();
        }
        if text.starts_with('{') && text.ends_with('}') {
            return match self.declarations.scope(text) {
                Scope::Known(members) => vec![Target::Inline(members)],
                Scope::Any(given) => self.resolve(&given, depth + 1),
                Scope::Unknown => Vec::new(),
            };
        }
        if let Some(inner) = text.strip_prefix('(').and_then(|rest| rest.strip_suffix(')')) {
            return self.resolve(inner, depth + 1);
        }
        if let Some(elements) = tuple_elements(text) {
            return elements.iter().flat_map(|element| self.resolve(element, depth + 1)).collect();
        }
        if let Some(element) = text.strip_suffix("[]") {
            return self.resolve(element, depth + 1);
        }
        if text.ends_with(']') {
            let open = dts::scan(text, 0, &['[']);
            if open > 0 && open < text.len() {
                let base = text.get(..open).unwrap_or_default();
                // An interface indexed by a type parameter, `DeviceOfKind[K][0]`, is a
                // map of what the call gives: each of its entries is a member.
                let mut out: Vec<Target> = dts::named_type(base)
                    .filter(|name| self.declarations.is_interface(name) && !self.is_settings(name))
                    .map(Target::Interface)
                    .into_iter()
                    .collect();
                let mut current = vec![base.to_owned()];
                for index in indexes(text.get(open..).unwrap_or_default()) {
                    current = current.iter().flat_map(|type_text| self.index_into(type_text, &index, depth + 1)).collect();
                }
                out.extend(current.iter().flat_map(|type_text| self.resolve(type_text, depth + 1)));
                return out;
            }
        }
        let Some((head, arguments)) = dts::generic_parts(text) else { return Vec::new() };
        match (head, arguments.as_slice()) {
            ("Promise" | "Readonly" | "Partial" | "Required" | "Omit" | "Pick" | "ReadonlyArray" | "Array", [inner, ..]) => self.resolve(inner, depth + 1),
            ("Record" | "ReadonlyMap" | "Map", [_, value]) => self.resolve(value, depth + 1),
            _ if self.is_settings(head) => Vec::new(),
            _ if self.declarations.is_interface(head) => vec![Target::Interface(head.to_owned())],
            _ if !self.hand_written_aliases.contains(head) => Vec::new(),
            _ => self.declarations.alias(head).map(|aliased| self.resolve(aliased, depth + 1)).unwrap_or_default(),
        }
    }

    /// The types `type_text[index]` gives: a tuple's element by number, an
    /// interface's member by its quoted name, or every member's for any
    /// other index (a type parameter or a union of names).
    fn index_into(&self, type_text: &str, index: &str, depth: usize) -> Vec<String> {
        if depth > MAX_RESOLVE_DEPTH {
            return Vec::new();
        }
        let type_text = type_text.trim();
        let type_text = type_text.strip_prefix("readonly ").unwrap_or(type_text).trim();
        if let Some(elements) = tuple_elements(type_text) {
            return match index.parse::<usize>() {
                Ok(number) => elements.get(number).cloned().into_iter().collect(),
                Err(_) => elements,
            };
        }
        let Some((head, _)) = dts::generic_parts(type_text) else { return Vec::new() };
        if self.is_settings(head) {
            return Vec::new();
        }
        if self.declarations.is_interface(head) {
            let quoted = index.strip_prefix('"').and_then(|rest| rest.strip_suffix('"'));
            return self
                .declarations
                .interface_members(head)
                .into_iter()
                .filter(|(_, member)| quoted.is_none_or(|name| member.name == name))
                .filter_map(|(_, member)| if let MemberKind::Property(given) = member.kind { Some(given) } else { None })
                .collect();
        }
        self.declarations.alias(head).map(|aliased| self.index_into(aliased, index, depth + 1)).unwrap_or_default()
    }

    /// Lists the members of what the type `text` leads to: an interface's
    /// under its own name, an object type written in place under `owner`.
    /// With `hand_written_only`, an interface is listed only if it is
    /// written by hand (a call's options).
    fn walk_type(&mut self, area: &'static str, owner: &str, text: &str, depth: usize, hand_written_only: bool) {
        if depth > MAX_WALK_DEPTH {
            return;
        }
        for target in self.resolve(text, 0) {
            match target {
                Target::Interface(name) => {
                    if hand_written_only && !self.hand_written.contains(&name) {
                        continue;
                    }
                    self.walk_interface(area, &name, depth);
                }
                Target::Inline(members) if !hand_written_only => self.walk_members(area, owner, &members, depth + 1),
                Target::Inline(_) => {}
            }
        }
    }

    fn walk_interface(&mut self, area: &'static str, name: &str, depth: usize) {
        if self.seen.insert(name.to_owned()) {
            let members = self.declarations.interface_members(name);
            self.walk_members(area, name, &members, depth + 1);
            // What a base's type arguments name is what the inherited calls take:
            // `Programs<synth80Address>`'s `program(address)` takes a `synth80Address`.
            for base in self.declarations.bases(name) {
                if let Some((_, arguments)) = dts::generic_parts(&base) {
                    for argument in arguments {
                        self.walk_type(area, name, &argument, depth + 1, true);
                    }
                }
            }
        }
    }

    /// Lists `members`, each under the interface that declares it, or under
    /// `owner` for the members of an object type written in place.
    fn walk_members(&mut self, area: &'static str, owner: &str, members: &[(Option<String>, Member)], depth: usize) {
        for (declared_in, member) in members {
            // A class's `constructor` stays: `new EventSource(...)` is how a script uses it.
            if member.name == "()" || member.name == "new" {
                continue;
            }
            if let MemberKind::Index(given) = &member.kind {
                self.walk_type(area, owner, given, depth, false);
                continue;
            }
            let id = format!("{}.{}", declared_in.as_deref().unwrap_or(owner), member.name);
            self.push(area, id.clone());
            self.follow(area, &id, member, depth);
        }
    }

    /// Follows a member: a property's type; a call's result, the options it
    /// takes and the events a listening call names.
    fn follow(&mut self, area: &'static str, id: &str, member: &Member, depth: usize) {
        match &member.kind {
            MemberKind::Property(given) => self.walk_type(area, id, given, depth, false),
            MemberKind::Method { parameters } => {
                if let Some(signature) = signature(&member.text) {
                    self.walk_type(area, id, &signature.returns, depth, false);
                    if LISTENING_CALLS.contains(&member.name.as_str()) {
                        self.events(&signature.generics, parameters, depth);
                    }
                }
                for parameter in parameters {
                    self.walk_type(area, id, &parameter_type(parameter), depth, true);
                }
            }
            MemberKind::Index(_) | MemberKind::Call => {}
        }
    }

    /// The events a listening call names in its first parameter: the event
    /// map it ranges over, each event with the fields its listener is
    /// given; or, for a call that names its types otherwise, what its
    /// listener is given.
    fn events(&mut self, generics: &str, parameters: &[String], depth: usize) {
        let Some(named) = parameters.first().map(|parameter| parameter_type(parameter)) else { return };
        // `<K extends keyof NtEventMap>(type: K, listener: (event: NtEventMap[K]) => void)`
        if let Some(map) = keyof_constraint(generics, &named) {
            self.walk_interface("events", &map, depth);
            return;
        }
        // The listener is the call's function parameter: the second of `addEventListener(type, listener)`, the third of
        // a renderer's `on(type, target, handler)`.
        let listener = parameters.iter().skip(1).map(|parameter| parameter_type(parameter)).find(|given| is_function_type(given));
        if let Some(listener) = listener.and_then(|given| listener_argument(&given)) {
            self.walk_type("events", &named, &listener, depth, false);
        }
    }
}

/// Whether `text` is a function's type, `(...) => R`.
fn is_function_type(text: &str) -> bool {
    let text = text.strip_prefix("new ").unwrap_or(text);
    let text = if text.starts_with('<') { text.get(dts::scan(text, 1, &['>']) + 1..).unwrap_or_default().trim_start() } else { text };
    if !text.starts_with('(') {
        return false;
    }
    let close = dts::scan(text, 1, &[')']);
    text.get(close + 1..).unwrap_or_default().trim_start().starts_with("=>")
}

/// A tuple type's element types, each without its label: `[address: number,
/// value: number]` gives `number` twice.
fn tuple_elements(text: &str) -> Option<Vec<String>> {
    let inner = text.strip_prefix('[')?.strip_suffix(']')?;
    if dts::scan(inner, 0, &[]) != inner.len() {
        return None;
    }
    Some(
        dts::split_top(inner, ',')
            .into_iter()
            .map(|element| {
                let colon = dts::scan(&element, 0, &[':']);
                let labelled = element
                    .get(..colon)
                    .is_some_and(|label| label.trim_end_matches('?').chars().all(|character| character.is_alphanumeric() || character == '_'));
                if colon < element.len() && labelled { element.get(colon + 1..).unwrap_or_default().trim().to_owned() } else { element }
            })
            .collect(),
    )
}

/// The indexes of an indexed access's tail, `[K][0]`, each without its
/// brackets.
fn indexes(mut tail: &str) -> Vec<String> {
    let mut out = Vec::new();
    while let Some(rest) = tail.strip_prefix('[') {
        let close = dts::scan(rest, 0, &[']']);
        out.push(rest.get(..close).unwrap_or_default().trim().to_owned());
        tail = rest.get(close + 1..).unwrap_or_default().trim_start();
    }
    out
}

/// A call's type parameters as written and its result's type.
struct Signature {
    generics: String,
    returns: String,
}

/// The parts of a method as the declarations write it, `name<T>(...): R`.
fn signature(text: &str) -> Option<Signature> {
    let text = text.strip_prefix("readonly ").unwrap_or(text);
    let name_end = text.find(|character: char| !(character.is_alphanumeric() || character == '_' || character == '$')).unwrap_or(text.len());
    let rest = text.get(name_end..)?.trim_start();
    let rest = rest.strip_prefix('?').unwrap_or(rest).trim_start();
    let (generics, rest) = if rest.starts_with('<') {
        let end = dts::scan(rest, 1, &['>']);
        (rest.get(..=end)?.to_owned(), rest.get(end + 1..)?.trim_start())
    } else {
        (String::new(), rest)
    };
    let rest = rest.strip_prefix('(')?;
    let close = dts::scan(rest, 0, &[')']);
    let returns = rest.get(close + 1..)?.trim_start().strip_prefix(':')?.trim().trim_end_matches(';').trim().to_owned();
    Some(Signature { generics, returns })
}

/// A parameter's type, `type: K` giving `K`.
fn parameter_type(parameter: &str) -> String {
    let colon = dts::scan(parameter, 0, &[':']);
    parameter.get(colon + 1..).unwrap_or_default().trim().to_owned()
}

/// The type of what a listener `(event: T) => void` is given.
fn listener_argument(listener: &str) -> Option<String> {
    let inner = listener.trim().strip_prefix('(')?;
    let close = dts::scan(inner, 0, &[')']);
    let parameters = dts::split_top(inner.get(..close)?, ',');
    parameters.first().map(|parameter| parameter_type(parameter))
}

/// The map `parameter` ranges over when the type parameters `generics`
/// constrain it as `keyof Map`.
fn keyof_constraint(generics: &str, parameter: &str) -> Option<String> {
    let inner = generics.strip_prefix('<')?.strip_suffix('>')?;
    dts::split_top(inner, ',').into_iter().find_map(|declared| {
        let (name, constraint) = declared.split_once(" extends ")?;
        (name.trim() == parameter).then(|| constraint.trim().strip_prefix("keyof ").map(|map| map.trim().to_owned())).flatten()
    })
}

/// Every member a script can reach, each with its area, sorted by area and
/// name.
#[must_use]
pub fn declared(declarations: &Declarations, limits: &BTreeMap<String, Value>) -> Vec<Declared> {
    let mut walker = Walker::new(declarations);
    // The limits cards first, so that a card's entries are counted as limits,
    // not in the area of the renderer whose `limits` holds them.
    for area in AREAS {
        let Some(card) = area.limits.and_then(|path| limits.get(path)) else { continue };
        let interface = card.get("interface").map(Value::shown).unwrap_or_default();
        for entry in card.get("entries").and_then(Value::as_array).unwrap_or_default() {
            if let Some(name) = entry.get("name") {
                walker.push("limits", format!("{interface}.{}", name.shown()));
            }
        }
    }
    let root = AREAS.first().map_or("Nt", |area| area.root.1);
    walker.seen.insert(root.to_owned());
    for (declared_in, member) in declarations.interface_members(root) {
        let area = area_of_member(&member.name);
        let id = format!("{}.{}", declared_in.as_deref().unwrap_or(root), member.name);
        walker.push(area, id.clone());
        walker.follow(area, &id, &member, 0);
    }
    for file in &declarations.files {
        // A global of a renderer's file is that renderer's (ReGIS's `regis`
        // template tag); the common file's are the web's.
        let global_area = AREAS
            .iter()
            .find(|area| area.files.contains(&file.path.as_str()) && area.root.0 != "nt")
            .map_or("web", |area| area_of_member(area.root.0.trim_start_matches("nt.")));
        for item in &file.items {
            match &item.kind {
                ItemKind::Function(text) => {
                    let id = format!("global.{}", item.name);
                    walker.push(global_area, id.clone());
                    if let Some(signature) = signature(&format!("{}{text}", item.name)) {
                        walker.walk_type(global_area, &id, &signature.returns, 0, false);
                    }
                }
                ItemKind::Const(given) => {
                    let id = format!("global.{}", item.name);
                    walker.push(global_area, id.clone());
                    walker.walk_type(global_area, &id, given, 0, false);
                }
                ItemKind::Interface { class: true, .. } => walker.walk_interface(global_area, &item.name, 0),
                ItemKind::Interface { .. } if AUGMENTED_GLOBALS.contains(&item.name.as_str()) => walker.walk_interface("common", &item.name, 0),
                _ => {}
            }
        }
    }
    let mut out = walker.out;
    out.sort();
    out
}

/// A string as JSON writes it.
fn json_string(text: &str) -> String {
    let mut out = String::with_capacity(text.len() + 2);
    out.push('"');
    for character in text.chars() {
        match character {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            control if u32::from(control) < 0x20 => {
                let _ = write!(out, "\\u{:04x}", u32::from(control));
            }
            other => out.push(other),
        }
    }
    out.push('"');
    out
}

/// One parameter as written, `name?: type` or `...name: type`, as JSON:
/// whether it may be left out, whether it is a rest parameter, its type.
fn parameter_json(parameter: &str) -> String {
    let parameter = parameter.trim();
    let rest = parameter.starts_with("...");
    let colon = dts::scan(parameter, 0, &[':']);
    let name = parameter.get(..colon).unwrap_or(parameter).trim();
    let optional = name.ends_with('?');
    let given = if colon < parameter.len() { parameter_type(parameter) } else { "unknown".to_owned() };
    format!("{{\"optional\":{optional},\"rest\":{rest},\"type\":{}}}", json_string(&given))
}

/// How many parameters a call requires.
fn required(parameters: &[String]) -> usize {
    parameters
        .iter()
        .filter(|parameter| {
            let parameter = parameter.trim();
            let colon = dts::scan(parameter, 0, &[':']);
            !parameter.starts_with("...") && !parameter.get(..colon).unwrap_or(parameter).trim().ends_with('?')
        })
        .count()
}

/// The members of an object type written in place as `text`, or none.
fn inline_members(declarations: &Declarations, text: &str) -> Vec<(Option<String>, Member)> {
    let text = text.trim();
    let text = text.strip_prefix("readonly ").unwrap_or(text).trim();
    if !text.starts_with('{') {
        return Vec::new();
    }
    match declarations.scope(text) {
        Scope::Known(members) => members,
        Scope::Any(_) | Scope::Unknown => Vec::new(),
    }
}

/// `members` as JSON, a call's overloads once, by the signature that
/// requires the fewest arguments.
fn members_json(declarations: &Declarations, members: &[(Option<String>, Member)], depth: usize) -> String {
    let mut chosen: Vec<&(Option<String>, Member)> = Vec::new();
    for entry in members {
        let (_, member) = entry;
        if member.name == "()" || member.name == "new" || matches!(member.kind, MemberKind::Index(_) | MemberKind::Call) {
            continue;
        }
        match chosen.iter_mut().find(|(_, other)| other.name == member.name) {
            Some(slot) => {
                if let (MemberKind::Method { parameters: new }, MemberKind::Method { parameters: old }) = (&member.kind, &slot.1.kind)
                    && required(new) < required(old)
                {
                    *slot = entry;
                }
            }
            None => chosen.push(entry),
        }
    }
    let mut out = String::from("[");
    for (index, (declared_in, member)) in chosen.into_iter().enumerate() {
        if index > 0 {
            out.push(',');
        }
        let (given, parameters) = match &member.kind {
            MemberKind::Property(given) => (given.clone(), "null".to_owned()),
            MemberKind::Method { parameters } => (
                signature(&member.text).map(|signature| signature.returns).unwrap_or_default(),
                format!("[{}]", parameters.iter().map(|parameter| parameter_json(parameter)).collect::<Vec<_>>().join(",")),
            ),
            MemberKind::Index(_) | MemberKind::Call => continue,
        };
        let inner = if depth < MAX_WALK_DEPTH { members_json(declarations, &inline_members(declarations, &given), depth + 1) } else { "[]".to_owned() };
        let _ = write!(
            out,
            "{{\"name\":{},\"in\":{},\"type\":{},\"parameters\":{parameters},\"inner\":{inner}}}",
            json_string(&member.name),
            declared_in.as_deref().map_or_else(|| "null".to_owned(), json_string),
            json_string(&given),
        );
    }
    out.push(']');
    out
}

/// What the conformance suite reads of the declarations, as one JSON object:
/// `members`, every member a script can reach as `[AREA, ID]` (`declared`);
/// `interfaces`, every declared interface and class but the sound settings'
/// (whose members the kind pages read from the tables), each a list of its
/// members and its bases': `name`, `in` (the interface that declares it),
/// `type` (a property's type, a call's result), `parameters` (a call's, each
/// `optional`, `rest` and `type`; null for a property) and `inner` (the
/// members of an object type written in place as that type).
#[must_use]
pub fn conformance_json(declarations: &Declarations, limits: &BTreeMap<String, Value>) -> String {
    let mut out = String::from("{\"members\":[");
    for (index, entry) in declared(declarations, limits).iter().enumerate() {
        if index > 0 {
            out.push(',');
        }
        let _ = write!(out, "[{},{}]", json_string(entry.area), json_string(&entry.id));
    }
    out.push_str("],\"interfaces\":{");
    let walker = Walker::new(declarations);
    let mut names = BTreeSet::new();
    for file in &declarations.files {
        for item in &file.items {
            if matches!(item.kind, ItemKind::Interface { .. }) && !walker.is_settings(&item.name) {
                names.insert(item.name.clone());
            }
        }
    }
    for (index, name) in names.iter().enumerate() {
        if index > 0 {
            out.push(',');
        }
        let _ = write!(out, "{}:{}", json_string(name), members_json(declarations, &declarations.interface_members(name), 0));
    }
    out.push_str("}}");
    out
}

#[cfg(test)]
#[allow(clippy::unwrap_used, reason = "a test")]
mod tests {
    use super::*;

    const SOURCE: &str = r#"
interface CycleEnd {
  readonly id: string;
}
interface Drawing {
  readonly lines: number;
}
// ---------------------------------------------------------------- signatures: test
interface Options {
  readonly tempo: number;
}
interface NtEventMap {
  tick: NtTickEvent;
}
interface NtTickEvent {
  readonly tick: number;
}
type NtPointerType = "click" | "pointerdown";
interface Box {
  put(): void;
}
interface Kinds {
  one: [Box, number];
  two: [Other, string];
}
interface Other {
  readonly size: number;
}
interface Nt {
  readonly version: number;
  addEventListener<K extends keyof NtEventMap>(type: K, listener: (event: NtEventMap[K]) => void): void;
  on(type: NtPointerType, target: string, handler: (event: NtTickEvent) => void): Box;
  on(type: "cycleend", target: string, handler: (event: CycleEnd) => void): Box;
  make<K extends keyof Kinds>(kind: K): Kinds[K][0] | null;
  readonly budget: { readonly used: number };
  start(options: Options, drawing: Drawing): void;
}
declare const nt: Nt;
interface Response {
  readonly ok: boolean;
}
declare function fetch(url: string): Promise<Response>;
"#;

    #[test]
    fn lists_members_results_events_and_globals() {
        let declarations = Declarations::read(&[("api/generated/nt-common.d.ts".into(), SOURCE.into())]).unwrap();
        let ids: Vec<(&str, String)> = declared(&declarations, &BTreeMap::new()).into_iter().map(|declared| (declared.area, declared.id)).collect();
        let expected: Vec<(&str, String)> = [
            ("common", "Box.put"),
            ("common", "Kinds.one"),
            ("common", "Kinds.two"),
            ("common", "Nt.addEventListener"),
            ("common", "Nt.budget"),
            ("common", "Nt.budget.used"),
            ("common", "Nt.make"),
            ("common", "Nt.on"),
            ("common", "Nt.start"),
            ("common", "Nt.version"),
            ("common", "Options.tempo"),
            ("common", "Other.size"),
            ("events", "CycleEnd.id"),
            ("events", "NtEventMap.tick"),
            ("events", "NtTickEvent.tick"),
            ("web", "Response.ok"),
            ("web", "global.fetch"),
            ("web", "global.nt"),
        ]
        .into_iter()
        .map(|(area, id)| (area, id.to_owned()))
        .collect();
        assert_eq!(ids, expected);
    }

    #[test]
    fn writes_what_the_conformance_suite_reads() {
        let declarations = Declarations::read(&[("api/generated/nt-common.d.ts".into(), SOURCE.into())]).unwrap();
        let written = conformance_json(&declarations, &BTreeMap::new());
        let parsed = crate::json::parse(&written).unwrap();
        let nt = parsed.get("interfaces").and_then(|interfaces| interfaces.get("Nt")).and_then(Value::as_array).unwrap();
        let start = nt.iter().find(|member| member.get("name").and_then(Value::as_str) == Some("start")).unwrap();
        assert_eq!(start.get("in").and_then(Value::as_str), Some("Nt"));
        assert_eq!(start.get("type").and_then(Value::as_str), Some("void"));
        let parameters = start.get("parameters").and_then(Value::as_array).unwrap();
        assert_eq!(parameters.len(), 2);
        assert_eq!(parameters.first().and_then(|parameter| parameter.get("type")).and_then(Value::as_str), Some("Options"));
        let budget = nt.iter().find(|member| member.get("name").and_then(Value::as_str) == Some("budget")).unwrap();
        let inner = budget.get("inner").and_then(Value::as_array).unwrap();
        assert_eq!(inner.first().and_then(|member| member.get("name")).and_then(Value::as_str), Some("used"));
        assert_eq!(parsed.get("members").and_then(Value::as_array).map(<[Value]>::len), Some(18));
        assert_eq!(json_string("a\"b\\c\n"), "\"a\\\"b\\\\c\\n\"");
        assert_eq!(parameter_json("...values?: unknown[]"), "{\"optional\":true,\"rest\":true,\"type\":\"unknown[]\"}");
    }

    #[test]
    fn reads_signatures_and_tuples() {
        let signature = signature("on<K extends keyof M>(type: K, listener: (event: M[K]) => void): NtListener").unwrap();
        assert_eq!(signature.generics, "<K extends keyof M>");
        assert_eq!(signature.returns, "NtListener");
        assert_eq!(tuple_elements("[address: number, value?: Box]").unwrap(), ["number", "Box"]);
        assert_eq!(indexes("[K][0]"), ["K", "0"]);
        assert!(is_function_type("(event: NtTickEvent) => void"));
        assert!(!is_function_type("(Box | null)"));
        assert_eq!(keyof_constraint("<K extends keyof NtEventMap>", "K").as_deref(), Some("NtEventMap"));
    }
}
