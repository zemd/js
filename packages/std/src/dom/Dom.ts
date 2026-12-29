export * as Caret from "./Caret.ts";
export * as Experimental from "./Experimental.ts";
export * as Fragment from "./Fragment.ts";
export * as Iterate from "./Iterate.ts";
export * as Selection from "./Selection.ts";
export * as TreeWalker from "./TreeWalker.ts";

export {
  isDocumentFragment,
  isHTMLElement,
  isComment,
  isText,
  isContentEditable,
  isBlockElement,
} from "./Check.ts";
export { getElementByClientCoordinates } from "./getElementByClientCoordinates.ts";
export { removeNestedElementsWithTagName } from "./removeNestedElementsWithTagName.ts";
export {
  getCommentNode,
  getNearestBlockElement,
  getNearestChildTextNode,
  getNextSiblings,
  getParentElements,
} from "./Traversal.ts";

/** Copy explicitly allowed attributes, excluding any forbidden names. */
export const copyAttributes = (
  sourceElement: Element,
  targetElement: Element,
  opts: Partial<{
    allowedAttributes: string[];
    forbiddenAttributes: string[];
  }> = {},
): void => {
  const { allowedAttributes = [], forbiddenAttributes = [] } = opts;
  for (const attr of sourceElement.attributes) {
    if (!allowedAttributes.includes(attr.name)) {
      continue;
    }
    if (forbiddenAttributes.includes(attr.name)) {
      continue;
    }
    targetElement.setAttributeNS(null, attr.name, attr.value);
  }
};
