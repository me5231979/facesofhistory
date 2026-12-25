// Removes email addresses and phone numbers from chat text before it goes to the AI provider.
// This is a history chat, so years, dates, year ranges and big round numbers must survive.
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

const S = "[\\s.\\u2010-\\u2015-]"; // one space, dot or dash between digits
const PHONES = [
  // International: +44 20 7946 0958, +44 (0)20 7946 0958, 0044 20..., 011 44 20...
  `(?:(?<!\\d)\\+|(?<![\\d.,])(?:00|011)${S}?)\\(?[1-9](?:[\\s.()/\\u2010-\\u2015-]{0,3}\\d){7,14}(?!\\d)`,
  // National with a leading 0: 020 7946 0958, 06 12 34 56 78, (02) 9374 4000, 030/1234567
  `(?<![\\d.,/-])\\(?0[1-9]\\d{0,4}(?:\\)|/)?${S}?\\d{2,8}(?:${S}\\d{2,6}){0,4}(?!\\d)`,
  // US and Canada
  "(?:\\+?\\d{1,2}[\\s.-]?)?(?:\\(\\d{3}\\)|\\d{3})[\\s.-]?\\d{3}[\\s.-]?\\d{4}\\b",
  // Area code in brackets: (11) 91234-5678
  `\\(\\d{2,3}\\)\\s?\\d{3,5}${S}?\\d{4}(?!\\d)`,
  // Groups with no prefix: 612 345 678, 612 34 56 78, 98765 43210, 138 1234 5678, 55 1234 5678
  `(?<![\\d.,/-])(?:[5-9]\\d{2}(?:${S}\\d{3}){2}|[5-9]\\d{2}(?:${S}\\d{2}){3}|[6-9]\\d{4}${S}\\d{5}|1[3-9]\\d${S}\\d{4}${S}\\d{4}|[1-9]\\d${S}\\d{4}${S}\\d{4})(?!\\d)`,
  // One long run of digits
  "(?<![\\d.,])\\d{9,15}(?!,?\\d)",
].map((p) => new RegExp(p, "g"));

const D = "(?:0?[1-9]|[12]\\d|3[01])", Y = "(?:1\\d|20)\\d\\d", X = "[\\s./-]";
// 04-14-1865, 1865 04 14, 1861-1865, 1 000 000 000, 60000 70000
const NOT_PHONE = new RegExp(`(?<!\\d)(?:${D}${X}${D}${X}${Y}|${Y}${X}${D}${X}${D}|[12]\\d{3}\\D{1,3}[12]\\d{3})(?!\\d)|0{3}\\D?0{3}$|^\\d+0{3}\\D\\d+0{3}$`);
const isPhone = (m) => m.replace(/\D/g, "").length >= 9 && (/^(?:\+|\(?0\d\d)/.test(m) || !NOT_PHONE.test(m));

export function redact(text) {
  return PHONES.reduce((t, re) => t.replace(re, (m) => (isPhone(m) ? "[phone removed]" : m)), text.replace(EMAIL, "[email removed]"));
}
