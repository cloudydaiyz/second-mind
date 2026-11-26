import { MOVE_TO_CUSTOM_BOOKMARK_TITLE, REPLACE_CUSTOM_BOOKMARK_TITLE } from "./today";
import { ui } from "./utils";

export function getWeekTemplateMenu() {
  return ui.createMenu('Update Week Template')
    .addItem('Update Current Week', 'updateCurrentWeekDates')
    .addItem('Update Upcoming Week', 'updateUpcomingWeekDates')
    .addItem('Update Custom Week', 'updateCustomWeekDates');
}

export function getTodayMenu() {
  return ui.createMenu('Move Today')
    .addItem('Move to next Daily Bookmark', 'moveTodayToNextDailyBookmark')
    .addItem('Move to next bookmark', 'moveTodayToNextBookmark')
    .addItem('Replace next bookmark', 'replaceNextBookmarkWithToday')
    .addItem(MOVE_TO_CUSTOM_BOOKMARK_TITLE, 'moveTodayToCustomBookmark')
    .addItem(REPLACE_CUSTOM_BOOKMARK_TITLE, 'replaceCustomBookmarkWithToday')
}

export function buildSecondMindMenu() {
  return ui.createMenu("Second Mind")
    .addSubMenu(getWeekTemplateMenu())
    .addSubMenu(getTodayMenu());
}