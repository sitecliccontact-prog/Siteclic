/** « vendredi 12 décembre », « vendredi 1er janvier » (date AAAA-MM-JJ). */
export function dateLong(iso: string) {
  return new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })
    .format(new Date(`${iso}T12:00:00Z`))
    .replace(/(^|\s)1(\s)/, "$11er$2");
}
