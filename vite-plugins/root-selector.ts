/**
 * Rewrites `:root` to `:host` in a selector: `:root` matches nothing inside a
 * shadow root. A shadow host only matches its qualifiers inside `:host(...)`;
 * pseudo-elements are subjects in their own right and stay outside, e.g.
 * `:root.dark::before` becomes `:host(.dark)::before`.
 */
import selectorParser, { type Node, type Root, type Selector } from 'postcss-selector-parser';

const isRoot = (node: Node) => node.type === 'pseudo' && node.value.toLowerCase() === ':root';

function rewriteCompound(compound: Node[]) {
  const root = compound.find(isRoot);
  if (!root) return;
  const boundary = compound.findIndex((node) => selectorParser.isPseudoElement(node));
  const modifiers = compound.slice(0, boundary < 0 ? compound.length : boundary).filter((node) => !isRoot(node));
  const host = selectorParser.pseudo({ value: ':host' });
  host.spaces.before = compound[0]!.spaces.before;
  host.spaces.after = root.spaces.after;
  root.replaceWith(host);
  for (const node of compound) if (node !== root && isRoot(node)) node.remove();
  if (modifiers.every((node) => node.type === 'comment')) return;
  const argument = selectorParser.selector({ value: '' });
  for (const node of modifiers) {
    node.remove();
    node.spaces.before = '';
    argument.append(node as Parameters<Selector['append']>[0]);
  }
  host.append(argument);
}

function rewriteList(list: Root | Extract<Node, { type: 'pseudo' }>) {
  const seen = new Set<string>();
  for (const selector of [...list.nodes]) {
    let compound: Node[] = [];
    const compounds = [compound];
    for (const node of selector.nodes) {
      if (node.type === 'pseudo') rewriteList(node);
      if (node.type === 'combinator') compounds.push((compound = []));
      else compound.push(node);
    }
    compounds.forEach(rewriteCompound);
    // `:root, :host` now names the same branch twice.
    const text = String(selector).trim();
    if (seen.has(text)) selector.remove();
    else seen.add(text);
  }
}

const processor = selectorParser(rewriteList);

export function shadowRootSelector(selector: string): string {
  return /:root\b/i.test(selector) ? processor.processSync(selector) : selector;
}
