export const practicalB35Slugs = ["offline-phrase-board","multi-recipe-shopping-list","static-keyboard-focus-order"] as const;
export type PracticalB35Slug = (typeof practicalB35Slugs)[number];
export function isPracticalB35(slug: string): slug is PracticalB35Slug {
  return (practicalB35Slugs as readonly string[]).includes(slug);
}

export function phraseBoard(text: string) {
  if (text.length > 1000) throw new Error("Use 12 short phrases or fewer.");
  const phrases = text.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
  if (phrases.length < 2 || phrases.length > 12 || phrases.some((x) => [...x].length > 45 || /[\u0000-\u001f\u007f]/.test(x))) throw new Error("Enter 2–12 phrases, one per line, with up to 45 characters each.");
  return phrases;
}

type Fraction = [bigint, bigint];
function ratio(a: bigint, b: bigint): Fraction {
  let x = a, y = b;
  while (y) [x, y] = [y, x % y];
  return [a / x, b / x];
}
function quantity(value: string): Fraction {
  const f = /^(?:(\d{1,5}) )?(\d{1,5})\/(\d{1,4})$/.exec(value);
  const d = /^(\d{1,5})(?:\.(\d{1,5}))?$/.exec(value);
  if (f && BigInt(f[3]) > BigInt(0)) return ratio(BigInt(f[2]) + BigInt(f[1] || 0) * BigInt(f[3]), BigInt(f[3]));
  if (d) return ratio(BigInt(d[1] + (d[2] ?? "")), BigInt(10) ** BigInt(d[2]?.length ?? 0));
  throw new Error("Use a whole number, decimal, fraction or mixed fraction, such as 1 1/2.");
}
function fractionText([a,b]: Fraction) {
  const w = a / b, n = a % b;
  return n ? (w ? `${w} ${n}/${b}` : `${n}/${b}`) : w.toString();
}
export function shoppingList(text: string) {
  if (text.length > 18_000) throw new Error("Use at most 18,000 characters.");
  const lines = text.trim().split(/\r?\n/).filter((x) => x.trim());
  if (lines.length > 120) throw new Error("Use at most 120 ingredient rows.");
  const recipes = new Set<string>();
  const groups = new Map<string, {name: string; unit: string; total: Fraction; sources: {recipe: string; amount: string; unit: string}[]}>();
  for (const line of lines) {
    const [recipe,name,amount,sourceUnit,...extra] = line.split("|").map((x) => x.trim());
    if (extra.length || ![recipe,name,amount,sourceUnit].every((x) => x && x.length <= 80 && !/[\u0000-\u001f\u007f]/.test(x))) throw new Error("Use four fields: Recipe | Ingredient | Amount | Unit.");
    recipes.add(recipe.toLowerCase());
    const [numerator,b] = quantity(amount);
    let a = numerator;
    const lower = sourceUnit.toLowerCase();
    const unit = lower === "kg" ? "g" : lower === "l" || lower === "ml" ? "mL" : lower;
    if (lower === "kg" || lower === "l") a *= BigInt(1000);
    const key = name.toLowerCase() + "\0" + unit;
    const group = groups.get(key) ?? {name,unit,total:[BigInt(0),BigInt(1)] as Fraction,sources:[]};
    const [g,h] = group.total;
    group.total = ratio(a*h + g*b,b*h);
    if (group.total[1].toString().length > 24) throw new Error("Choose simpler fractions for that ingredient.");
    group.sources.push({recipe,amount,unit:sourceUnit});
    groups.set(key,group);
  }
  if (recipes.size < 2 || recipes.size > 12) throw new Error("Enter ingredients from 2–12 named recipes.");
  return [...groups.values()].map(({total,...rest}) => ({...rest, amount: fractionText(total)}));
}

type FocusCard = {tag: string; id: string; line: number; tab: number; skip?: string};
const focusAllowed = new Set("html body main header footer nav article aside section div p ul li ol h1 h2 h3 h4 h5 h6 span strong em label form a button input textarea select option optgroup fieldset legend br hr".split(" "));
const focusVoid = new Set(["input","br","hr"]);
export function focusTriage(text: string) {
  if (!text.trim() || new TextEncoder().encode(text).length > 65536) throw new Error("Paste a simple HTML snippet of at most 64 KiB.");
  const identifying = /^[\w-]{1,64}$/u;
  const stack: {tag: string; hidden: boolean; inert: boolean}[] = [];
  const kept: FocusCard[] = [], skipped: FocusCard[] = [];
  let cursor = 0, nodes = 0, line = 1;
  const attribute = /\s+([A-Za-z_:][\w:.-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`/]+)))?/y;
  const tagRx = /<(\/)?([A-Za-z][A-Za-z0-9-]*)/y;
  const endTextarea = /<\/textarea\s*>/gi;
  const whitespaceEnd = /\s*>/y;
  const count = (x: string) => (x.match(/\n/g) ?? []).length;
  function unsupported(): never { throw new Error(`Unsupported or malformed markup near line ${line}. Use simple closed tags, with no scripts, style, frames or media.`); }
  while (cursor < text.length) {
    let start = text.indexOf("<", cursor);
    if (stack.at(-1)?.tag === "textarea") {
      endTextarea.lastIndex = cursor;
      start = endTextarea.exec(text)?.index ?? -1;
    }
    if (start < 0) break;
    line += count(text.slice(cursor, start));
    if (text.startsWith("<!--", start)) {
      const end = text.indexOf("-->", start + 4);
      if (end < 0) unsupported();
      cursor = end + 3; line += count(text.slice(start, cursor)); continue;
    }
    tagRx.lastIndex = start;
    const m = tagRx.exec(text);
    if (!m) return unsupported();
    const tag = m[2].toLowerCase();
    const parent = stack.at(-1)?.tag;
    if (!focusAllowed.has(tag) || tag === "fieldset" || ++nodes > 300) return unsupported();
    if (!m[1] && ((parent === "select" && !["option","optgroup"].includes(tag)) || (parent === "optgroup" && tag !== "option") || parent === "option" || tag === "option" && parent !== "select" && parent !== "optgroup" || tag === "optgroup" && parent !== "select")) return unsupported();
    const attrs = new Map<string,string>();
    let i = tagRx.lastIndex;
    for (;;) {
      whitespaceEnd.lastIndex = i;
      if (whitespaceEnd.exec(text)) {i = whitespaceEnd.lastIndex; break;}
      attribute.lastIndex = i;
      const a = attribute.exec(text);
      if (!a || m[1]) return unsupported();
      const name = a[1].toLowerCase();
      if (attrs.has(name) || !/^(id|class|tabindex|hidden|inert|disabled|href|type|name|value|required|placeholder|title|for|role|aria-[\w-]+)$/.test(name)) return unsupported();
      attrs.set(name,a[2] ?? a[3] ?? a[4] ?? "");
      i = attribute.lastIndex;
    }
    if (m[1]) {
      if (stack.pop()?.tag !== tag) return unsupported();
    } else {
      const hidden = attrs.has("hidden") || stack.some((x) => x.hidden), inert = attrs.has("inert") || stack.some((x) => x.inert);
      const type = (attrs.get("type") ?? "").toLowerCase();
      if (tag === "input" && type === "radio" || ((tag === "button" || tag === "a") && stack.some((x) => x.tag === "button" || x.tag === "a"))) return unsupported();
      const ti = attrs.get("tabindex");
      if (ti !== undefined && !/^[+-]?\d{1,5}$/.test(ti)) return unsupported();
      const native = ["button","input","textarea","select"].includes(tag);
      if (native || tag === "a" || ti !== undefined) {
        const id = attrs.get("id") ?? "", record: FocusCard = {tag,id:identifying.test(id) ? id : "",line,tab:ti === undefined ? 0 : Number(ti)};
        if (hidden || tag === "input" && type === "hidden") record.skip = "Hidden";
        else if (inert) record.skip = "Inert";
        else if (native && attrs.has("disabled")) record.skip = "Disabled";
        else if (record.tab < 0) record.skip = "Negative tabindex";
        else if (tag === "a" && !attrs.has("href") && ti === undefined) record.skip = "Link without href";
        (record.skip ? skipped : kept).push(record);
        if (kept.length + skipped.length > 80) return unsupported();
      }
      if (!focusVoid.has(tag)) stack.push({tag,hidden,inert});
    }
    line += count(text.slice(start,i)); cursor = i;
  }
  if (stack.length) return unsupported();
  const ordered = kept.slice().sort((a,b) => (a.tab || Infinity) - (b.tab || Infinity) || 0);
  return {ordered,skipped,positive:kept.filter((x) => x.tab > 0).length};
}
