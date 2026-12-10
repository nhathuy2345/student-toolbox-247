import * as Sentry from "@sentry/nextjs";

export function captureApiError(err: unknown, context: { route: string; extra?: Record<string, unknown> }) {
  console.error(`[API Error] ${context.route}:`, err);
  if (process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN) {
    Sentry.withScope((scope) => {
      scope.setTag("api.route", context.route);
      if (context.extra) {
        scope.setExtras(context.extra);
      }
      Sentry.captureException(err instanceof Error ? err : new Error(String(err)));
    });
  }
}
