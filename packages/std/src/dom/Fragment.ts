/** Serialize the fragment as HTML without moving its children. */
export const toString = (fragment: DocumentFragment): string => {
  const wrapper = fragment.ownerDocument.createElement("div");
  wrapper.append(fragment.cloneNode(true));
  return wrapper.innerHTML;
};
