// src/mocks/server.ts
import { HttpResponse, http } from "msw/http";
import { setupServer } from "msw/node";

const localeHandler = http.get(
  "http://localhost/locales/en/translation.json",
  () => {
    return HttpResponse.json({});
  }
);

const handlers = [localeHandler].filter(Boolean);

export const server = setupServer(...handlers);
