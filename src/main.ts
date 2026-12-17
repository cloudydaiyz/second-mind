import { buildSecondMindMenu } from "./menu";

function onOpen() {
  buildSecondMindMenu().addToUi();
}

Object.assign(globalThis, { onOpen });