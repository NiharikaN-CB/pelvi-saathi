import { act, render } from "@testing-library/react";
import { RouterProvider, createMemoryHistory, createRouter } from "@tanstack/react-router";
import { routeTree } from "@/routeTree.gen";

/*
 * The root route's shellComponent renders <html><head><body>. In a browser that
 * is the document itself, but under Testing Library it would be nested inside a
 * <div>, and a nested <body> makes Radix dialogs loop forever in jsdom. Tests
 * render the real route tree without the document shell.
 */
(routeTree.options as { shellComponent?: unknown }).shellComponent = undefined;

/** Renders the real app (all routes, shell, nav) at `path` with in-memory history. */
export async function renderApp(path: string) {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  await act(async () => {
    render(<RouterProvider router={router} />);
    await router.load();
  });
  return router;
}
