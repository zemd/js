import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test, type JSHandle, type Page } from "playwright/test";

const moduleSource = await readFile(new URL(import.meta.resolve("@zemd/std-modules/dom")), "utf8");
type DomNamespace = typeof import("./index.ts").Dom;

const loadDom = async (page: Page): Promise<JSHandle<DomNamespace>> => {
  return page.evaluateHandle(async (source) => {
    const url = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
    try {
      const { Dom } = (await import(url)) as typeof import("./index.ts");
      return Dom;
    } finally {
      URL.revokeObjectURL(url);
    }
  }, moduleSource);
};

test("Dom.Selection checks the whole range and Dom.Caret collapses it", async ({ page }) => {
  await page.setContent("<strong><em>Hello</em></strong> World");
  const dom = await loadDom(page);
  const result = await dom.evaluate((Dom) => {
    const em = document.querySelector("em");
    const start = em?.firstChild;
    const end = document.body.lastChild;
    if (!em || !start || !end || !Dom.isText(start) || !Dom.isText(end)) {
      throw new TypeError("Expected formatted and plain text");
    }

    const selection = Dom.Selection.selectRange(start, 1, start, 4);
    const formatted = {
      text: selection.toString(),
      bold: Dom.Selection.isBold(),
      italic: Dom.Selection.isItalic(),
      code: Dom.Selection.isCode(),
    };
    Dom.Selection.selectRange(start, 1, end, 2);
    const mixed = Dom.Selection.isBold();
    Dom.Caret.moveToElement(em, 2);
    const inElement = selection.anchorNode === start && selection.anchorOffset === 2;
    Dom.Caret.moveToNode(end, 3);
    const inNode = selection.anchorNode === end && selection.anchorOffset === 3;
    return { formatted, mixed, inElement, inNode, collapsed: selection.isCollapsed };
  });
  assert.deepEqual(result, {
    formatted: { text: "ell", bold: true, italic: true, code: false },
    mixed: false,
    inElement: true,
    inNode: true,
    collapsed: true,
  });
});

test("Dom.TreeWalker and Dom.Iterate filter descendants and respect block boundaries", async ({
  page,
}) => {
  await page.setContent(
    '<main contenteditable data-block="1"><!--skip--><b>A</b><i><!--id:1--><b>B</b></i></main>',
  );
  const dom = await loadDom(page);
  const result = await dom.evaluate((Dom) => {
    const root = document.querySelector("main");
    const last = document.querySelector("i b");
    if (!root || !last) {
      throw new TypeError("Expected nested formatting elements");
    }
    const range = document.createRange();
    range.selectNodeContents(root);
    const comment = Dom.TreeWalker.forComments(root, "id:").nextNode();
    return {
      comment: comment?.nodeValue,
      sameComment: Dom.getCommentNode(root, "id:") === comment,
      firstTag: Dom.TreeWalker.forElementsWithTagName(root, "B").nextNode()?.textContent,
      tags: Array.from(Dom.Iterate.elementsWithTagName(root, "B"), (node) => {
        return node.textContent;
      }),
      firstInRange: Dom.TreeWalker.forRange(range, NodeFilter.SHOW_ELEMENT).nextNode()?.nodeName,
      text: Array.from(Dom.Iterate.textInRange(range), (node) => {
        return node.nodeValue;
      }),
      parents: Array.from(Dom.Iterate.parentElements(last), (node) => {
        return node.tagName;
      }),
      block: Dom.getNearestBlockElement(last) === root,
    };
  });
  assert.deepEqual(result, {
    comment: "id:1",
    sameComment: true,
    firstTag: "A",
    tags: ["A", "B"],
    firstInRange: "B",
    text: ["A", "B"],
    parents: ["B", "I"],
    block: true,
  });
});

test("Dom.Fragment.toString serializes HTML without moving the original nodes", async ({
  page,
}) => {
  const dom = await loadDom(page);
  const result = await dom.evaluate((Dom) => {
    const fragment = document.createDocumentFragment();
    const empty = Dom.Fragment.toString(fragment);
    const strong = document.createElement("strong");
    strong.textContent = "A & B";
    fragment.append("Before ", strong, document.createComment("end"));

    const html = Dom.Fragment.toString(fragment);
    return { empty, html, preserved: fragment.childNodes[1] === strong };
  });
  assert.deepEqual(result, {
    empty: "",
    html: "Before <strong>A &amp; B</strong><!--end-->",
    preserved: true,
  });
});

type ClonePart = "before" | "after";

const cloneAroundStrongText = async (
  page: Page,
  html: string,
  withText: string,
  part: ClonePart,
): Promise<string> => {
  await page.setContent(`<main id="container">${html}</main>`);

  const dom = await loadDom(page);
  return dom.evaluate(
    (Dom, { replacement, selectedPart }) => {
      const container = document.querySelector("#container");
      const selectedNode = container?.querySelector("strong")?.firstChild;
      if (!(container instanceof HTMLElement) || !(selectedNode instanceof Text)) {
        throw new TypeError("browser fixture did not contain the expected strong text node");
      }

      const fragment = Dom.Experimental.cloneTree(
        container,
        selectedNode,
        document.createTextNode(replacement),
        selectedPart,
      );
      return Dom.Fragment.toString(fragment);
    },
    { replacement: withText, selectedPart: part },
  );
};

test.describe("Dom.Experimental.cloneTree", () => {
  test("creates the structure before a nested text node", async ({ page }) => {
    assert.strictEqual(
      await cloneAroundStrongText(page, "<strong>Hello</strong> World", "Hello", "before"),
      "<strong>Hello</strong>",
    );
  });

  test("creates the structure after a nested text node", async ({ page }) => {
    assert.strictEqual(
      await cloneAroundStrongText(page, "<strong>Hello</strong> World", "", "after"),
      " World",
    );
  });

  test("preserves siblings on the selected side of the boundary", async ({ page }) => {
    assert.strictEqual(
      await cloneAroundStrongText(
        page,
        "Before <strong>selected</strong><em> after</em>",
        "selected",
        "before",
      ),
      "Before <strong>selected</strong>",
    );
    assert.strictEqual(
      await cloneAroundStrongText(
        page,
        "Before <strong>selected</strong><em> after</em>",
        "",
        "after",
      ),
      "<em> after</em>",
    );
  });
});
