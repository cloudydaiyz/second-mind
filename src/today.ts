import { body, documentTab, doc, MenuDefinition } from "./utils";

export const MOVE_TO_CUSTOM_BOOKMARK_TITLE = "Move to custom bookmark";
export const REPLACE_CUSTOM_BOOKMARK_TITLE = "Replace custom bookmark";
export const MOVE_HEADING_TO_CUSTOM_BOOKMARK_TITLE = "Move heading to custom bookmark";
export const REPLACE_CUSTOM_BOOKMARK_WITH_HEADING_TITLE = "Replace custom bookmark with heading";
const DAILY_BOOKMARK_TEXT = "Daily Bookmark";
const HEADING_TEXT = "PLACEHOLDER HEADING";

/** 
 * Information for a elemenet at a point in time. 
 * This info may be stale if elemenet is modified after retrieving this object.
 */
interface ElementInfo {
  id: string;
  element: GoogleAppsScript.Document.Element;
  index: number;
}

function toElementInfo(element: GoogleAppsScript.Document.Element, id: string = "") {
  return {
    id,
    element,
    index: body.getChildIndex(element),
  }
}

function customBookmarkPrompt(title: string) {
  const ui = DocumentApp.getUi();
  const selectCustomBookmarkPrompt = "Enter the bookmark ID. "
    + "You can find it in the link to the bookmark.";
  const customBookmarkResponse = ui.prompt(
    title,
    selectCustomBookmarkPrompt,
    ui.ButtonSet.OK_CANCEL
  );

  if (customBookmarkResponse.getSelectedButton() == ui.Button.CANCEL) {
    return undefined;
  }
  return customBookmarkResponse.getResponseText();
}

/**
 * Moves an arbitrary element to a target child index within a destination container.
 * 
 * @param {GoogleAppsScript.Document.Element} element The element to move.
 * @param {GoogleAppsScript.Document.Body|GoogleAppsScript.Document.TableCell} targetContainer The destination container.
 * @param {number} targetIndex The zero-based child index where the element should be inserted.
 * @return {} The newly inserted element.
 */
function moveElement(
  element: GoogleAppsScript.Document.Element,
  targetContainer: GoogleAppsScript.Document.Body,
  targetIndex: number
): GoogleAppsScript.Document.Element {
  const type = element.getType();
  const parent = element.getParent();

  // Adjust targetIndex if moving downward within the same container
  if (parent && parent.getType() === targetContainer.getType()) {
    console.time(`moveToElement getChildIndex`);
    const currentIndex = parent.getChildIndex(element);
    console.timeEnd(`moveToElement getChildIndex`);
    if (currentIndex < targetIndex) {
      targetIndex--;
    }
  }

  // Detach the element (or use element.copy() if moving across different documents)
  console.time(`moveToElement removeFromParent`);
  const detached = element.removeFromParent();
  console.timeEnd(`moveToElement removeFromParent`);
  let inserted;

  const insertTypeLabel = `moveToElement insert type ${type}`;
  console.time(insertTypeLabel);
  switch (type) {
    case DocumentApp.ElementType.PARAGRAPH:
      inserted = targetContainer.insertParagraph(targetIndex, detached.asParagraph());
      break;
    case DocumentApp.ElementType.LIST_ITEM:
      inserted = targetContainer.insertListItem(targetIndex, detached.asListItem());
      break;
    case DocumentApp.ElementType.TABLE:
      inserted = targetContainer.insertTable(targetIndex, detached.asTable());
      break;
    case DocumentApp.ElementType.PAGE_BREAK:
      inserted = targetContainer.insertPageBreak(targetIndex, detached.asPageBreak());
      break;
    case DocumentApp.ElementType.HORIZONTAL_RULE:
      inserted = targetContainer.insertHorizontalRule(targetIndex);
      break;
    case DocumentApp.ElementType.INLINE_IMAGE:
      inserted = targetContainer.insertImage(targetIndex, detached.asInlineImage());
      break;
    default:
      throw new Error("Unsupported element type for direct container insertion: " + type);
  }
  console.timeEnd(insertTypeLabel);

  return inserted;
}

/** 
 * Move the text at `srcElement` to the text at `dstElement` while preserving the `srcElement`'s 
 * bookmark, if it has one. 
 */
function moveToElement(
  srcElement: ElementInfo,
  dstElement: ElementInfo,
  replace = false,
) {
  console.time("moveToElement");
  console.log("srcElement text", srcElement.element.asText().getText());
  let srcIndex = srcElement.index;
  let dstIndex = dstElement.index;
  if (replace) {
    if (srcIndex < dstIndex) {
      dstIndex = dstIndex - 1;
    } else if (srcIndex > dstIndex) {
      srcIndex--;
    }
    dstElement.element.removeFromParent();
  }
  console.log('srcIndex', srcIndex, 'dstIndex', dstIndex);

  if (srcIndex < dstIndex) {
    while (srcIndex < dstIndex && srcIndex < body.getNumChildren()) {
      console.time(`moveToElement moveElement ${srcIndex}`);
      moveElement(body.getChild(srcIndex + 1), body, srcIndex);
      console.timeEnd(`moveToElement moveElement ${srcIndex}`);
      srcIndex++;
    }
  } else {
    const stopIndex = replace ? dstIndex : dstIndex + 1;
    while (srcIndex > stopIndex) {
      console.time(`moveToElement moveElement ${srcIndex}`);
      moveElement(body.getChild(srcIndex - 1), body, srcIndex + 1);
      console.timeEnd(`moveToElement moveElement ${srcIndex}`);
      srcIndex--;
    }
  }
  console.log("element moved");
  console.timeEnd("moveToElement");
}

function getAllBookmarks(documentTab: GoogleAppsScript.Document.DocumentTab): ElementInfo[] {
  const allBookmarks: ElementInfo[] = documentTab.getBookmarks().map(bookmark => {
    const element = bookmark.getPosition().getElement();
    return toElementInfo(element, bookmark.getId());
  });
  allBookmarks.sort((a, b) => a.index - b.index);
  return allBookmarks;
}

function getBookmarkInfoById(id?: string, fromElements?: ElementInfo[]): ElementInfo {
  if (!id) {
    const scriptProperties = PropertiesService.getScriptProperties();
    const todayId = scriptProperties.getProperty("todayId");
    if (!todayId) {
      throw new Error("Unable to perform action: todayId script property is not configured.");
    }
    id = todayId;
  }

  if (!fromElements) {
    fromElements = getAllBookmarks(documentTab);
  }

  console.log(id, fromElements.map(b => b.id));
  const bookmark = fromElements.find(e => e.id == id);
  if (!bookmark) {
    throw new Error("Unable to perform action: unable to find today's bookmark.");
  }
  return bookmark;
}

function findNextHeading(fromElement: ElementInfo | null, headingText: string) {
  let firstSearchResult = null;
  if (fromElement) {
    const fromElementRange = doc.newRange().addElement(fromElement.element).build();
    firstSearchResult = fromElementRange.getRangeElements()[0]!;
  }

  let nextHeading: GoogleAppsScript.Document.Element | null = null;
  let searchResult = body.findElement(
    DocumentApp.ElementType.PARAGRAPH,
    firstSearchResult,
  );

  while (searchResult) {
    const found = searchResult.getElement().asParagraph();
    if (found.getText() == headingText && found.getHeading() !== DocumentApp.ParagraphHeading.NORMAL) {
      nextHeading = found;
      break;
    }

    searchResult = body.findElement(
      DocumentApp.ElementType.PARAGRAPH,
      searchResult,
    );
  }
  return nextHeading;
}

function findNextBookmark(bookmarkInfo: ElementInfo, allBookmarks: ElementInfo[]) {
  let nextBookmark: ElementInfo | null = null;
  for (let i = 0; i < allBookmarks.length - 1; i++) {
    console.log(i);
    const currentBookmark = allBookmarks[i]!;
    if (currentBookmark.id == bookmarkInfo.id) {
      console.log("bookmark found");
      nextBookmark = allBookmarks[i + 1]!;
      break;
    }
  }
  return nextBookmark;
}

function findNextBookmarkAfterElement(element: ElementInfo, allBookmarks: ElementInfo[]) {
  let nextBookmark: ElementInfo | null = null;
  for (let i = 0; i < allBookmarks.length - 1; i++) {
    console.log(i);
    const currentBookmark = allBookmarks[i]!;
    if (body.getChildIndex(currentBookmark.element) > element.index) {
      nextBookmark = currentBookmark;
      break;
    }
  }
  return nextBookmark;
}

function todayToNextDailyBookmark() {
  const today = getBookmarkInfoById();
  const nextDailyBookmarkEle = findNextHeading(today, DAILY_BOOKMARK_TEXT);
  if (!nextDailyBookmarkEle) {
    throw new Error("Unable to perform action: unable to find the next daily bookmark.");
  }

  const nextDailyBookmark = toElementInfo(nextDailyBookmarkEle, "daily-bookmark");
  console.log(today.index, nextDailyBookmark.index);
  moveToElement(today, nextDailyBookmark);
}

function todayToNextBookmark(replace = false) {
  const allBookmarks = getAllBookmarks(documentTab);
  const today = getBookmarkInfoById(undefined, allBookmarks);
  const nextBookmark = findNextBookmark(today, allBookmarks);
  if (!nextBookmark) {
    console.error("Unable to perform action: next bookmark not found");
    return;
  }
  moveToElement(today, nextBookmark, replace);
}

function headingToNextBookmark(replace = false) {
  let heading = findNextHeading(null, HEADING_TEXT);
  if (!heading) {
    throw new Error("Unable to perform action: unable to find heading.");
  }
  const headingInfo = toElementInfo(heading, "example-heading");

  const allBookmarks = getAllBookmarks(documentTab);
  const nextBookmark = findNextBookmarkAfterElement(headingInfo, allBookmarks);
  if (!nextBookmark) {
    console.error("Unable to perform action: next bookmark not found");
    return;
  }

  moveToElement(headingInfo, nextBookmark, replace);
}

export function todayToCustomBookmark(customBookmarkId: string, replace = false) {
  const scriptProperties = PropertiesService.getScriptProperties();
  const todayId = scriptProperties.getProperty("todayId");
  if (!todayId) {
    console.error("Unable to perform action: todayId script property is not configured.");
    return;
  }

  const fromElements = getAllBookmarks(documentTab);
  const today = getBookmarkInfoById(todayId, fromElements);
  const customBookmark = getBookmarkInfoById(customBookmarkId, fromElements);
  moveToElement(today, customBookmark, replace);
}

export function headingToCustomBookmark(customBookmarkId: string, replace = false) {
  let heading = findNextHeading(null, HEADING_TEXT);
  if (!heading) {
    throw new Error("Unable to perform action: unable to find heading.");
  }
  const headingInfo = toElementInfo(heading, "example-heading");

  const fromElements = getAllBookmarks(documentTab);
  const customBookmark = getBookmarkInfoById(customBookmarkId, fromElements);
  moveToElement(headingInfo, customBookmark, replace);
}

export function moveTodayToNextDailyBookmark() {
  todayToNextDailyBookmark();
}

export function moveTodayToNextBookmark() {
  todayToNextBookmark();
}

export function replaceNextBookmarkWithToday() {
  todayToNextBookmark(true);
}

export function moveTodayToCustomBookmark() {
  const customBookmarkId = customBookmarkPrompt(MOVE_TO_CUSTOM_BOOKMARK_TITLE);
  if (customBookmarkId) {
    todayToCustomBookmark(customBookmarkId);
  }
}

export function replaceCustomBookmarkWithToday() {
  const customBookmarkId = customBookmarkPrompt(REPLACE_CUSTOM_BOOKMARK_TITLE);
  if (customBookmarkId) {
    todayToCustomBookmark(customBookmarkId, true);
  }
}

export function moveHeadingToNextDailyBookmark() {
  let heading = findNextHeading(null, HEADING_TEXT);
  if (!heading) {
    throw new Error("Unable to perform action: unable to find heading.");
  }
  const headingInfo = toElementInfo(heading, "example-heading");

  const nextDailyBookmarkEle = findNextHeading(headingInfo, DAILY_BOOKMARK_TEXT);
  if (!nextDailyBookmarkEle) {
    throw new Error("Unable to perform action: unable to find the next daily bookmark.");
  }
  const nextDailyBookmark = toElementInfo(nextDailyBookmarkEle, "daily-bookmark");

  moveToElement(headingInfo, nextDailyBookmark);
}

function moveHeadingToNextBookmark() {
  headingToNextBookmark();
}

function replaceNextBookmarkWithHeading() {
  headingToNextBookmark(true);
}

export function moveHeadingToCustomBookmark() {
  const customBookmarkId = customBookmarkPrompt(MOVE_HEADING_TO_CUSTOM_BOOKMARK_TITLE);
  if (customBookmarkId) {
    headingToCustomBookmark(customBookmarkId);
  }
}

export function replaceCustomBookmarkWithHeading() {
  const customBookmarkId = customBookmarkPrompt(REPLACE_CUSTOM_BOOKMARK_WITH_HEADING_TITLE);
  if (customBookmarkId) {
    headingToCustomBookmark(customBookmarkId, true);
  }
}

export const moveTodayDefinition: MenuDefinition = {
  menuName: 'Move Today',
  items: {
    'Move to next Daily Bookmark': { moveTodayToNextDailyBookmark },
    'Move to next bookmark': { moveTodayToNextBookmark },
    'Replace next bookmark': { replaceNextBookmarkWithToday },
    [MOVE_TO_CUSTOM_BOOKMARK_TITLE]: { moveTodayToCustomBookmark },
    [REPLACE_CUSTOM_BOOKMARK_TITLE]: { replaceCustomBookmarkWithToday },
    'Move heading to next Daily Bookmark': { moveHeadingToNextDailyBookmark },
    'Move heading to next bookmark': { moveHeadingToNextBookmark },
    'Replace next bookmark with heading': { replaceNextBookmarkWithHeading },
    [MOVE_HEADING_TO_CUSTOM_BOOKMARK_TITLE]: { moveHeadingToCustomBookmark },
    [REPLACE_CUSTOM_BOOKMARK_WITH_HEADING_TITLE]: { replaceCustomBookmarkWithHeading },
  }
}