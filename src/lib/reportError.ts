/**
 * The one place errors are reported. Never swallow an error silently: call this instead.
 * Task 7 (Sentry) forwards these to Sentry; until then they go to the console.
 */
export function reportError(error: unknown, context?: string): void {
  console.error(context ? `[${context}]` : '[error]', error);
}
