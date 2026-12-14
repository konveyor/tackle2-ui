import { BrowserRouter as Router } from "react-router";

import { fireEvent, render, screen } from "@app/test-config/test-utils";

import { BreadCrumbPath } from "../BreadCrumbPath";

describe("BreadCrumbPath", () => {
  it("links ancestor breadcrumbs but not the current page", () => {
    render(
      <Router>
        <BreadCrumbPath
          breadcrumbs={[
            {
              title: "first",
              path: "/first",
            },
            {
              title: "second",
              path: "/second",
            },
            {
              title: "third",
              path: "/third",
            },
          ]}
        />
      </Router>
    );
    expect(screen.getByRole("link", { name: "first" })).toHaveAttribute(
      "href",
      "/first"
    );
    expect(screen.getByRole("link", { name: "second" })).toHaveAttribute(
      "href",
      "/second"
    );
    expect(screen.getByText("third")).toBeVisible();
    expect(
      screen.queryByRole("link", { name: "third" })
    ).not.toBeInTheDocument();
  });

  it("Given a function path, should callback", () => {
    const secondBreadcrumbSpy = jest.fn();

    render(
      <Router>
        <BreadCrumbPath
          breadcrumbs={[
            {
              title: "first",
              path: "/first",
            },
            {
              title: "second",
              path: secondBreadcrumbSpy,
            },
            {
              title: "third",
              path: "/third",
            },
          ]}
        />
      </Router>
    );

    const button = screen.getByRole("button");

    fireEvent.click(button);
    expect(secondBreadcrumbSpy).toHaveBeenCalledTimes(1);
  });
});
