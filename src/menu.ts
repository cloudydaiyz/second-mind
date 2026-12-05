import { MenuDefinition } from "./utils";
import { weekTemplateDefinition } from "./week-template";
import { moveTodayDefinition } from "./today";

function buildMenuFromDefinition(definition: MenuDefinition) {
  const ui = DocumentApp.getUi();
  let newMenu = ui.createMenu(definition.menuName);
  for (const itemName in definition.items) {
    const actionItem = definition.items[itemName]!;
    const functionName = Object.keys(actionItem)[0]!;
    newMenu = newMenu.addItem(itemName, functionName);
  }
  return newMenu;
}

export function buildSecondMindMenu() {
  const weekTemplateMenu = buildMenuFromDefinition(weekTemplateDefinition);
  const moveTodayMenu = buildMenuFromDefinition(moveTodayDefinition);

  const ui = DocumentApp.getUi();
  return ui.createMenu("Second Mind")
    .addSubMenu(weekTemplateMenu)
    .addSubMenu(moveTodayMenu);
}