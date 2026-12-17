import { type HttpHandler, HttpResponse, http } from "msw/http";

import { hub } from "@app/api/rest";

import data from "./questionnaireData";

/**
 * Simple stub handlers as place holders until hub API is ready.
 *
 * Handler structure modeled after hub api handler:
 *   https://github.com/konveyor/tackle2-hub/blob/main/api/tag.go
 */
const handlers: HttpHandler[] = [
  http.get(hub`/questionnaires/id/:questionnaireId`, ({ params }) => {
    const { questionnaireId } = params;

    const id = parseInt(questionnaireId as string);

    if (id in data) {
      return HttpResponse.json(data[id]);
    } else {
      return HttpResponse.json(
        { error: "Questionnaire not found" },
        { status: 404 }
      );
    }
  }),
  http.get(hub`/questionnaires`, () => {
    console.log(
      "%cquestionnaire stub%c \u{1f916} %s",
      "font-weight: bold; color: green;",
      "font-weight: normal; color: auto;",
      `get the list of questionnaires`
    );

    const dataAsList = Array.from(Object.values(data));
    return HttpResponse.json(dataAsList);
  }),

  http.put(hub`/questionnaires/:id`, async ({ params, request }) => {
    const { id } = params;
    const updates = (await request.json()) as (typeof data)[number];

    console.log(
      "%cquestionnaire stub%c \u{1f916} %s",
      "font-weight: bold; color: green;",
      "font-weight: normal; color: auto;",
      `update questionnaire ${id} \u{2192}`,
      updates
    );

    const id_ = Number(Array.isArray(id) ? id[0] : id);
    if (id_ in data) {
      data[id_] = updates;
      return new HttpResponse(null, { status: 204 });
    }
    return new HttpResponse(null, { status: 404 });
  }),

  http.delete(hub`/questionnaires/:id`, ({ params }) => {
    const { id } = params;
    console.log(
      "%cquestionnaire stub%c \u{1f916} %s",
      "font-weight: bold; color: green;",
      "font-weight: normal; color: auto;",
      `delete questionnaire ${id}`
    );

    const id_ = Number(Array.isArray(id) ? id[0] : id);
    if (id_ in data) {
      delete data[id_];
      return new HttpResponse(null, { status: 204 });
    }
    return new HttpResponse(null, { status: 404 });
  }),
];

export default handlers;
