import * as Iterate from "./Iterate.ts";

export const isBold = (): boolean => {
  return isWrappedIn("STRONG");
};

export const isItalic = (): boolean => {
  return isWrappedIn("EM");
};

export const isUnderline = (): boolean => {
  return isWrappedIn("U");
};

export const isStrikeThrough = (): boolean => {
  return isWrappedIn("S");
};

export const isCode = (): boolean => {
  return isWrappedIn("CODE");
};

const hasAncestor = (node: Node, tagName: string): boolean => {
  for (const parent of Iterate.parentElements(node)) {
    if (parent.tagName === tagName) {
      return true;
    }
  }
  return false;
};

/** Check that every selected text node has a matching ancestor inside its block. */
export const isWrappedIn = (tagName: string): boolean => {
  const selection = globalThis.getSelection();

  if (!selection || selection.isCollapsed) {
    return false;
  }
  const range = selection.getRangeAt(0);

  let hasText = false;
  for (const node of Iterate.textInRange(range)) {
    hasText = true;
    if (!hasAncestor(node, tagName)) {
      return false;
    }
  }

  return hasText;
};

/**
 * NOTE: Do not forget to call `selection.removeAllRanges()` once
 * you are done with the selection.
 *
 * CAUTION: The method will throw an error if it is not possible to
 * get selection object.
 */
export const selectRange = (
  nodeStart: Text,
  nodeStartOffset: number,
  nodeEnd: Text,
  nodeEndOffset: number,
): Selection => {
  const range = document.createRange();
  range.setStart(nodeStart, nodeStartOffset);
  range.setEnd(nodeEnd, nodeEndOffset);
  const selection = globalThis.getSelection();
  if (!selection) {
    throw new Error("Selection is needed for this test.");
  }
  selection.removeAllRanges();
  selection.addRange(range);
  return selection;
};
