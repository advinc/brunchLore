// Where people can post questions no card fits. null hides "History is typing…". The README says how to fill this in:
// { post: "https://docs.google.com/forms/d/e/…/formResponse", field: "entry.…", read: "https://docs.google.com/spreadsheets/d/e/…/pub?…&output=csv" }
const BOARD = {
  post: "https://docs.google.com/forms/d/e/1FAIpQLSdovP2xSbOIFImQTH3IFW7E1WUpAsGGZfp7x6l1egTGjLMxDQ/formResponse",
  field: "entry.523057410",
  read: "https://docs.google.com/spreadsheets/d/e/2PACX-1vSnsFcV6PkM5S1bQuzjiQQvsorBQRdiiBa7OD2MgKZpEZrQdjA8uPZpVi3-I8AD4eZM3WLIT-JmI47_/pub?gid=393083635&single=true&output=csv",
};
// On the website and in the Chrome extension.
export const board = location.hostname === "brunchlore.com" || location.protocol === "chrome-extension:" ? BOARD : null;

// The iPhone, iPad and Mac app keeps its own copy, so it works with no connection.
export const feed = globalThis.ironyApp ? "/feed.json" : "https://brunchlore.com/feed.json";
// The Safari extension brings the cards that shipped with the app, for when brunchlore.com can't be reached.
export const spare = location.protocol === "safari-web-extension:" ? "/feed.json" : null;
