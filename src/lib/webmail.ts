/** Jury 29/12 n°3 : boîte mail à ouvrir en un geste après l'inscription, selon l'adresse. */
const BOXES: [RegExp, string, string][] = [
  [/^(gmail|googlemail)\.com$/, "Gmail", "https://mail.google.com/mail/"],
  [/^(outlook|hotmail|live|msn)\.(com|fr)$/, "Outlook", "https://outlook.live.com/mail/"],
  [/^(yahoo\.(com|fr)|ymail\.com)$/, "Yahoo Mail", "https://mail.yahoo.com/"],
  [/^(icloud|me|mac)\.com$/, "iCloud Mail", "https://www.icloud.com/mail"],
];

export function webmail(email: string): { name: string; url: string } | null {
  const domain = email.trim().toLowerCase().split("@")[1] ?? "";
  const box = BOXES.find(([re]) => re.test(domain));
  return box ? { name: box[1], url: box[2] } : null;
}
