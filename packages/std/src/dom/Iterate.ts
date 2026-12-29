import * as Check from "./Check.ts";
import * as TreeWalker from "./TreeWalker.ts";

/** Yield matching descendants in document order. */
export const elementsWithTagName = function* (node: Node, tagName: string): Generator<Node> {
  const walker = TreeWalker.forElementsWithTagName(node, tagName);
  while (walker.nextNode()) {
    yield walker.currentNode;
  }
};

/** Start at the node itself if it is an element and stop before the nearest block. */
export const parentElements = function* (node: Node): Generator<HTMLElement> {
  let current = Check.isHTMLElement(node) ? node : node.parentElement;
  while (current && !Check.isBlockElement(current)) {
    yield current;
    current = current.parentElement;
  }
};

/** Yield text nodes intersecting the range in document order. */
export const textInRange = function* (range: Range): Generator<Node> {
  const walker = TreeWalker.forRange(range);
  while (walker.nextNode()) {
    yield walker.currentNode;
  }
};
