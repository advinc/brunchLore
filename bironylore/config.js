// Where people can post questions no card fits. null hides "History is typing…". The README says how to fill this in:
// { post: "https://docs.google.com/forms/d/e/…/formResponse", field: "entry.…", read: "https://docs.google.com/spreadsheets/d/e/…/pub?…&output=csv" }
const BOARD = null;
export const board = location.hostname === "brunchlore.com" ? BOARD : null;

export const feed = "https://brunchlore.com/feed.json";
