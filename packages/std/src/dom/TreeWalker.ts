import * as Check from "./Check.ts";

/** Match descendant comments whose data starts with the given prefix. */
export const forComments = <T extends string>(node: Node, prefix: T): TreeWalker => {
  return document.createTreeWalker(node, NodeFilter.SHOW_COMMENT, {
    acceptNode(node: Comment) {
      return node.data.startsWith(prefix) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
    },
  });
};

/** Match descendant elements by their exact DOM tag name. */
export const forElementsWithTagName = (node: Node, tagName: string): TreeWalker => {
  return document.createTreeWalker(node, NodeFilter.SHOW_ELEMENT, {
    acceptNode(node: Element) {
      return node.tagName === tagName ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
    },
  });
};

type ShowFilter = typeof NodeFilter.SHOW_TEXT | typeof NodeFilter.SHOW_ELEMENT;

/** Walk text nodes or elements intersecting the range. */
export const forRange = (
  range: Range,
  whatToShow: ShowFilter = NodeFilter.SHOW_TEXT,
): TreeWalker => {
  // A TreeWalker skips its root, so start above a selection within one text node.
  const ancestor = range.commonAncestorContainer;
  const container = Check.isText(ancestor) ? (ancestor.parentElement ?? ancestor) : ancestor;

  return document.createTreeWalker(container, whatToShow, {
    acceptNode(node) {
      return range.intersectsNode(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
    },
  });
};
