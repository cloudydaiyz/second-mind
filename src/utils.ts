export const doc = DocumentApp.getActiveDocument();
export const body = doc.getBody();
export const documentTab = doc.getActiveTab().asDocumentTab();

/** Should only have one entry: the function to be added to the menu */
type MenuItemAction = { [K: string]: () => void }

export type MenuDefinition = {
  menuName: string,
  items: Record<string, MenuItemAction>,
}