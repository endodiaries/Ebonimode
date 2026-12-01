import type { Instrumentation } from "next";

/** Every server error (pages, server actions, route handlers) goes to the error reporter. */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { reportError } = await import("@/lib/monitoring");
  const digest = typeof err === "object" && err !== null && "digest" in err ? String((err as { digest: unknown }).digest) : undefined;
  await reportError({ error: err, where: `${context.routerKind} ${context.routeType} ${context.routePath}`, url: request.path, method: request.method, digest });
};
