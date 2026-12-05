// Only web addresses may become links: a stored "javascript:" address would run code when clicked.
export function webUrl(url: string | null | undefined): string | null {
  return url && /^https?:\/\//i.test(url) ? url : null
}
