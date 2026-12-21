import {
  ApolloClient,
  ApolloLink,
  ApolloProvider,
  InMemoryCache,
  Observable
} from '@apollo/client';
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider
} from '@tanstack/react-router';
import { render } from '@testing-library/react';
import { print } from 'graphql';
import { JSDOM } from 'jsdom';
import type { ReactNode } from 'react';

import ErrorPage from '@/error';
import NotFound from '@/not-found';

const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'http://localhost'
});
Object.assign(globalThis, {
  window: dom.window,
  document: dom.window.document,
  HTMLElement: dom.window.HTMLElement,
  Element: dom.window.Element,
  Node: dom.window.Node,
  navigator: dom.window.navigator,
  localStorage: dom.window.localStorage,
  IS_REACT_ACT_ENVIRONMENT: true
});

/** jsdom lacks IntersectionObserver; AccountAddressCell needs one to mount. */
class NeverIntersectingObserver {
  root = null;

  rootMargin = '0px';

  thresholds = [0];

  observe() {}

  unobserve() {}

  disconnect() {}

  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

/** One indexer reply: the data to return, or an Error to fail the request. */
export type IndexerResponse = Record<string, unknown> | Error;

/**
 * Renders `page` inside a router that uses the app's 404 and error pages,
 * backed by an indexer that answers each request with the next response.
 * A request with no response left fails the test's query loudly.
 */
export function renderIndexerPage(
  page: ReactNode,
  responses: IndexerResponse[]
) {
  Object.assign(globalThis, {
    IntersectionObserver: NeverIntersectingObserver
  });

  const queue = [...responses];
  const requests: Record<string, unknown>[] = [];
  const queries: string[] = [];

  const client = new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(
      (operation) =>
        new Observable((observer) => {
          requests.push(operation.variables);
          queries.push(print(operation.query));
          const response = queue.shift();
          if (!response) {
            observer.error(new Error('No indexer response queued'));
            return;
          }
          if (response instanceof Error) {
            observer.error(response);
            return;
          }
          observer.next({ data: response });
          observer.complete();
        })
    )
  });

  // Mirrors __root.tsx and main.tsx: notFound() thrown while rendering is
  // only caught when the root route sets notFoundComponent.
  const rootRoute = createRootRoute({
    notFoundComponent: NotFound,
    component: () => <Outlet />
  });
  const pageRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: () => page
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([pageRoute]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
    defaultNotFoundComponent: NotFound,
    defaultErrorComponent: ErrorPage
  });

  const view = render(
    <ApolloProvider client={client}>
      <RouterProvider router={router} />
    </ApolloProvider>
  );

  return { ...view, requests, queries };
}
