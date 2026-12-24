/** Only same-site paths, so `?next=` can't send people elsewhere. */
export function safeNext(value: string | string[] | undefined): string {
  return typeof value === "string" && /^\/(?![/\\])[\w\-./?=&%]*$/.test(value) ? value : "/";
}
