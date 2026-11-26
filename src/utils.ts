import { getTodayMenu } from "./today";
import { getWeekTemplateMenu } from "./week-template";

export const ui = DocumentApp.getUi();
export const doc = DocumentApp.getActiveDocument();
export const body = doc.getBody();
export const documentTab = doc.getActiveTab().asDocumentTab();

export function buildSecondMindMenu() {
  return ui.createMenu("Second Mind")
    .addSubMenu(getWeekTemplateMenu())
    .addSubMenu(getTodayMenu());
}