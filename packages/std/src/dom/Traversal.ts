import * as Check from "./Check.ts";
import * as TreeWalker from "./TreeWalker.ts";

/** Find the first descendant comment whose data starts with the given prefix. */
export const getCommentNode = <T extends string>(container: Node, prefix: T): Comment | null => {
  return TreeWalker.forComments(container, prefix).nextNode() as Comment | null;
};

/** Find the first block above the given node. */
export const getNearestBlockElement = (node: Node): HTMLElement | null => {
  let current = node.parentElement;
  while (current && !Check.isBlockElement(current)) {
    current = current.parentElement;
  }
  return current;
};

/** Find the first text node in the subtree, including the node itself. */
export const getNearestChildTextNode = (node: Node | null): Text | null => {
  if (!node || Check.isText(node)) {
    return node;
  }

  for (const child of node.childNodes) {
    const text = getNearestChildTextNode(child);
    if (text) {
      return text;
    }
  }

  return null;
};

/** Collect all following sibling nodes, deep-cloning them by default. */
export const getNextSiblings = (node: Node, clone: boolean = true): Node[] => {
  const result: Node[] = [];
  let nextSibling = node.nextSibling;
  while (nextSibling) {
    result.push(clone ? nextSibling.cloneNode(true) : nextSibling);
    nextSibling = nextSibling.nextSibling;
  }
  return result;
};

/** Collect ancestors starting at the parent and stopping before the nearest block. */
export const getParentElements = (node: Node): Element[] => {
  const result: Element[] = [];
  let current = node.parentElement;
  while (current && !Check.isBlockElement(current)) {
    result.push(current);
    current = current.parentElement;
  }
  return result;
};
