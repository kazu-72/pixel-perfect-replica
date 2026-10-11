import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Accept "/tools/" as well as "/tools" so prerendered folder pages (tools/index.html) load without redirects.
    trailingSlash: "preserve",
    defaultPreloadStaleTime: 0,
  });

  return router;
};
