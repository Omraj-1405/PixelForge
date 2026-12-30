// Vite writes all browser chunks one level below the site root, in assets/.
// Use that stable address even when a visitor opens a tool URL directly.
const source=import.meta.url
export const siteRoot = new URL(import.meta.env?.DEV ? '/' : '../', source)
export const asset = name => new URL(name,siteRoot).href
