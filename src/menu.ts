import { MOVE_TO_CUSTOM_BOOKMARK_TITLE, moveExampleHeading, moveTodayToCustomBookmark, moveTodayToNextBookmark, moveTodayToNextDailyBookmark, REPLACE_CUSTOM_BOOKMARK_TITLE, replaceCustomBookmarkWithToday, replaceNextBookmarkWithToday } from "./today";
import { updateCurrentWeekTemplate, updateUpcomingWeekTemplate, updateCustomWeekTemplate } from "./week-template";

Object.assign(globalThis, {
  updateCurrentWeekTemplate,
  updateUpcomingWeekTemplate,
  updateCustomWeekTemplate,
});

export function getWeekTemplateMenu() {
  const ui = DocumentApp.getUi();
  return ui.createMenu('Update Week Template')
    .addItem('Update Current Week', 'updateCurrentWeekTemplate')
    .addItem('Update Upcoming Week', 'updateUpcomingWeekTemplate')
    .addItem('Update Custom Week', 'updateCustomWeekTemplate');
}

Object.assign(globalThis, {
  moveTodayToNextDailyBookmark,
  moveTodayToNextBookmark,
  replaceNextBookmarkWithToday,
  moveTodayToCustomBookmark,
  replaceCustomBookmarkWithToday,
  moveExampleHeading,
});

export function getTodayMenu() {
  const ui = DocumentApp.getUi();
  return ui.createMenu('Move Today')
    .addItem('Move to next Daily Bookmark', 'moveTodayToNextDailyBookmark')
    .addItem('Move to next bookmark', 'moveTodayToNextBookmark')
    .addItem('Replace next bookmark', 'replaceNextBookmarkWithToday')
    .addItem(MOVE_TO_CUSTOM_BOOKMARK_TITLE, 'moveTodayToCustomBookmark')
    .addItem(REPLACE_CUSTOM_BOOKMARK_TITLE, 'replaceCustomBookmarkWithToday')
    .addItem('Move example heading', 'moveExampleHeading')
}

export function buildSecondMindMenu() {
  const ui = DocumentApp.getUi();
  return ui.createMenu("Second Mind")
    .addSubMenu(getWeekTemplateMenu())
    .addSubMenu(getTodayMenu());
}