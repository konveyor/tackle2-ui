// init @testing-library
import { TextEncoder } from "node:util";

import type { ReactNode } from "react";
import "@testing-library/jest-dom";
import { configure } from "@testing-library/react";

import { server } from "@mocks/server";

// initialize libraries like is done in ../../index.tsx
import "@app/dayjs";
import "@app/yup";

// React Router initializes a TextEncoder when the module loads; jsdom lacks it.
globalThis.TextEncoder = TextEncoder;

configure({ reactStrictMode: true });

// Mock the auth module so tests don't need a real OIDC provider.
// useAuth returns a fully-authenticated state with allScopesGranted: true by default
// so all scope gates pass. Override per-test with jest.spyOn(authModule, "useAuth").mockReturnValue(...)
jest.mock("@app/auth", () => {
  const actual = jest.requireActual("@app/auth");
  return {
    ...actual,
    useAuth: () => ({
      isLoaded: true,
      isAuthenticated: true,
      username: "test-user",
      scopes: new Set<string>(),
      allScopesGranted: true,
      signIn: jest.fn(),
      signOut: jest.fn(),
      manageAccount: jest.fn(),
    }),
  };
});

// Also mock react-oidc-context so any component that calls useAuth from
// react-oidc-context directly doesn't blow up without a provider.
jest.mock("react-oidc-context", () => ({
  useAuth: () => ({
    isLoading: false,
    isAuthenticated: true,
    user: null,
    error: undefined,
    signinRedirect: jest.fn(),
    signoutRedirect: jest.fn(),
  }),
  // useAutoSignin is called inside AuthReadyGate; no-op in tests.
  useAutoSignin: () => ({
    isLoading: false,
    isAuthenticated: true,
    error: undefined,
  }),
  // hasAuthParams checks the URL for OIDC callback params; always false in tests.
  hasAuthParams: () => false,
  AuthProvider: ({ children }: { children: ReactNode }) => children,
}));

jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useLocation: () => ({
    pathname: "localhost:3000/example/path",
  }),
}));

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

// Uncomment the following to see request logging in the console:

// server.events.on("request:start", ({ request }) => {
//   console.log(`Handling a request to ${request.url}`);
// });

// server.events.on("request:match", ({ request }) => {
//   console.log(`Request to ${request.url} was matched with a handler`);
// });

server.events.on("request:unhandled", ({ request }) => {
  console.warn(`Request to ${request.url} was not handled`);
});
