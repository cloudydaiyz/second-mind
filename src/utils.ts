export const doc = DocumentApp.getActiveDocument();
export const body = doc.getBody();
export const documentTab = doc.getActiveTab().asDocumentTab();

/** Should only have one entry: the function to be added to the menu */
type MenuItemAction = { [K: string]: () => void }

export type MenuDefinition = {
  menuName: string,
  items: Record<string, MenuItemAction>,
}

export function getRequiredScriptProperty(key: string) {
  const scriptProperties = PropertiesService.getScriptProperties();
  const property = scriptProperties.getProperty(key);
  if (!property) {
    throw new Error(`${key} script property is not configured.`);
  }
  return property;
}

export const TODAY_HEADING_TEXT = getRequiredScriptProperty("TODAY_HEADING_TEXT");