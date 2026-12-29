const collapseAt = (selection: Selection | null, node: Node, offset: number): void => {
  const range = document.createRange();
  range.setStart(node, offset);
  range.collapse(true);
  selection?.removeAllRanges();
  selection?.addRange(range);
};

/** Collapse the selection at an offset in the element's first child, if present. */
export const moveToElement = (element: Element, offset = 0): void => {
  const selection = globalThis.getSelection();
  if (selection && element.firstChild) {
    collapseAt(selection, element.firstChild, offset);
  }
};

/** Collapse the selection at the given offset in a node. */
export const moveToNode = (node: Node, offset = 0): void => {
  collapseAt(globalThis.getSelection(), node, offset);
};
