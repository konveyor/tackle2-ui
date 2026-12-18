import { HttpResponse, http } from "msw/http";

import { Application } from "@app/api/models";
import { hub } from "@app/api/rest";

function generateRandomId(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export const mockApplicationArray: Application[] = [
  {
    id: 1,
    name: "App 1",
    description: "Description for App 1",
    comments: "Sample comments for App 1",
    businessService: { id: 1, name: "Service 1" },
    tags: [
      { id: 1, name: "Tag 1" },
      { id: 2, name: "Tag 2" },
    ],
    owner: { id: 101, name: "John Doe" },
    contributors: [
      { id: 201, name: "Alice" },
      { id: 202, name: "Bob" },
    ],
    review: { id: 301, name: "Review 1" },
    identities: [
      { id: 401, name: "Identity 1" },
      { id: 402, name: "Identity 2" },
    ],
    binary: "app1-bin.zip",
    migrationWave: { id: 501, name: "Wave 1" },
    assessments: [{ id: 43, name: "test" }],
  },
];

const handlers = [
  // Commented out to avoid conflict with the real API
  http.get(hub`/applications`, () => {
    return HttpResponse.json(mockApplicationArray);
  }),
  http.get(hub`/applications/:id`, ({ params }) => {
    const { id } = params;
    const mockApplication = mockApplicationArray.find(
      (app) => app.id === parseInt(id as string, 10)
    );
    if (mockApplication) {
      return HttpResponse.json(mockApplication);
    } else {
      return HttpResponse.json(
        { message: "Application not found" },
        { status: 404 }
      );
    }
  }),
  http.post(hub`/applications`, async ({ request }) => {
    const newApplication = (await request.json()) as Application;
    newApplication.id = generateRandomId(1000, 9999);

    const existingApplicationIndex = mockApplicationArray.findIndex(
      (app) => app.id === newApplication.id
    );

    if (existingApplicationIndex !== -1) {
      mockApplicationArray[existingApplicationIndex] = newApplication;
      return HttpResponse.json(
        { message: "Application updated successfully" },
        { status: 200 }
      );
    } else {
      mockApplicationArray.push(newApplication);
      return HttpResponse.json(
        { message: "Application created successfully" },
        { status: 201 }
      );
    }
  }),
  http.delete(hub`/applications`, async ({ request }) => {
    const ids = (await request.json()) as number[];

    // Filter and remove applications from the mock array by their IDs
    ids.forEach((id) => {
      const existingApplicationIndex = mockApplicationArray.findIndex(
        (app) => app.id === id
      );

      if (existingApplicationIndex !== -1) {
        mockApplicationArray.splice(existingApplicationIndex, 1);
      }
    });

    return HttpResponse.json(
      { message: "Applications deleted successfully" },
      { status: 200 }
    );
  }),
];

export default handlers;
