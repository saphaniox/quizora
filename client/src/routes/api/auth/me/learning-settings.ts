import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/auth/me/learning-settings")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { proxyApiRequest } = await import("@/lib/api-proxy.server");
        return proxyApiRequest(request, "/auth/me/learning-settings");
      },
      PUT: async ({ request }) => {
        const { proxyApiRequest } = await import("@/lib/api-proxy.server");
        return proxyApiRequest(request, "/auth/me/learning-settings");
      },
    },
  },
});
