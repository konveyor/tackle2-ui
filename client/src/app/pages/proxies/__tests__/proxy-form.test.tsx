import { EventEmitter, once } from "node:events";

import "@testing-library/jest-dom";
import { HttpResponse, http } from "msw/http";

import { Proxy } from "@app/api/models";
import { NotificationsContext } from "@app/components/NotificationsContext";
import {
  createMockNotifications,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@app/test-config/test-utils";
import { server } from "@mocks/server";

import { Proxies } from "../proxies";

const deferredResponse = () => {
  const gate = new EventEmitter();
  return {
    promise: once(gate, "release"),
    release: () => gate.emit("release"),
  };
};

const renderProxySettings = (save: (proxy: Proxy) => Promise<number>) => {
  const proxies: Record<Proxy["kind"], Proxy> = {
    http: {
      id: 1,
      kind: "http",
      host: "old-http",
      port: 8080,
      enabled: true,
      excluded: [],
    },
    https: {
      id: 2,
      kind: "https",
      host: "old-https",
      port: 8080,
      enabled: true,
      excluded: [],
    },
  };
  const updates: Proxy[] = [];
  server.use(
    rest.get("/hub/proxies", (_, res, ctx) =>
      res(ctx.json(Object.values(proxies)))
    ),
    rest.put<Proxy>("/hub/proxies/:id", async (req, res, ctx) => {
      const proxy = await req.json<Proxy>();
      updates.push(proxy);
      const status = await save(proxy);
      if (status === 204) {
        proxies[proxy.kind] = proxy;
      }
      return res(ctx.status(status));
    })
  );
  const notifications = createMockNotifications();
  render(
    <NotificationsContext.Provider value={notifications}>
      <Proxies />
    </NotificationsContext.Provider>
  );
  return { updates, notify: notifications.pushNotification };
};

const changeHost = (input: HTMLElement, value: string) => {
  fireEvent.change(input, { target: { value } });
};

describe("Component: proxy-form", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    server.use(
      http.get("/hub/proxies", () => HttpResponse.json([])),
      http.get("/hub/identities", () => {
        return HttpResponse.json(
          [
            { id: 0, name: "proxy-cred", kind: "proxy" },
            { id: 1, name: "maven-cred", kind: "maven" },
            { id: 2, name: "source-cred", kind: "source" },
          ],
          { status: 200 }
        );
      })
    );
  });

  it("Display switch statements on initial load", async () => {
    render(<Proxies />);
    await screen.findByLabelText("HTTP proxy");

    await screen.findByLabelText("HTTPS proxy");
  });

  it("Show HTTP proxy form when switch button clicked", async () => {
    render(<Proxies />);
    const httpProxySwitch = await screen.findByLabelText("HTTP proxy");

    fireEvent.click(httpProxySwitch);
    await screen.findByLabelText("HTTP proxy host *");
    await waitFor(() =>
      expect(
        screen.queryByLabelText("HTTPS proxy host *")
      ).not.toBeInTheDocument()
    );
  });

  it("Show HTTPS proxy form when switch button clicked", async () => {
    render(<Proxies />);
    const httpsProxySwitch = await screen.findByLabelText("HTTPS proxy");

    fireEvent.click(httpsProxySwitch);
    await screen.findByLabelText("HTTPS proxy host *");
    await waitFor(() =>
      expect(
        screen.queryByLabelText("HTTP proxy host *")
      ).not.toBeInTheDocument()
    );
  });

  it("Select http proxy identity", async () => {
    render(<Proxies />);
    const httpProxySwitch = await screen.findByLabelText("HTTP proxy");
    fireEvent.click(httpProxySwitch);
    const httpProxyIdentitySwitch = await screen.findByLabelText(
      "HTTP proxy credentials"
    );
    fireEvent.click(httpProxyIdentitySwitch);

    const selectToggle = await screen.findByRole(
      "button",
      { name: /HTTP proxy credentials/i },
      { timeout: 3000 }
    );
    expect(selectToggle).toHaveTextContent("Select...");
    fireEvent.click(selectToggle);

    const httpOption = await screen.findByText(
      "proxy-cred",
      {},
      { timeout: 3000 }
    );
    fireEvent.click(httpOption);

    await waitFor(() => {
      expect(selectToggle).toHaveTextContent("proxy-cred");
      expect(screen.queryByText("maven-cred")).toBeNull();
      expect(screen.queryByText("source-cred")).toBeNull();
    });
  });

  it.each([
    "http://proxy.example.com",
    "https://proxy.example.com",
    "proxy.example.com/path",
    "proxy:8080",
    "bad host",
  ])("Rejects invalid HTTP proxy host: %s", async (invalidHost) => {
    render(<Proxies />);
    const httpProxySwitch = await screen.findByLabelText("HTTP proxy");
    fireEvent.click(httpProxySwitch);

    const hostInput = await screen.findByLabelText("HTTP proxy host *");
    fireEvent.change(hostInput, {
      target: { value: invalidHost },
    });
    fireEvent.blur(hostInput);

    await waitFor(() => {
      expect(
        screen.getByText("validation.invalidHostname")
      ).toBeInTheDocument();
    });
  });

  it.each([
    "http://proxy.example.com",
    "https://proxy.example.com",
    "proxy.example.com/path",
    "proxy:8080",
    "bad host",
  ])("Rejects invalid HTTPS proxy host: %s", async (invalidHost) => {
    render(<Proxies />);
    const httpsProxySwitch = await screen.findByLabelText("HTTPS proxy");
    fireEvent.click(httpsProxySwitch);

    const hostInput = await screen.findByLabelText("HTTPS proxy host *");
    fireEvent.change(hostInput, {
      target: { value: invalidHost },
    });
    fireEvent.blur(hostInput);

    await waitFor(() => {
      expect(
        screen.getByText("validation.invalidHostname")
      ).toBeInTheDocument();
    });
  });

  it("Select https proxy identity", async () => {
    render(<Proxies />);
    const httpsProxySwitch = await screen.findByLabelText("HTTPS proxy");
    fireEvent.click(httpsProxySwitch);
    const httpsProxyIdentitySwitch = await screen.findByLabelText(
      "HTTPS proxy credentials"
    );
    fireEvent.click(httpsProxyIdentitySwitch);

    const selectToggle = await screen.findByRole(
      "button",
      { name: /HTTPS proxy credentials/i },
      { timeout: 3000 }
    );
    expect(selectToggle).toHaveTextContent("Select...");
    fireEvent.click(selectToggle);

    const httpsOption = await screen.findByText(
      "proxy-cred",
      {},
      { timeout: 3000 }
    );
    fireEvent.click(httpsOption);

    await waitFor(() => {
      expect(selectToggle).toHaveTextContent("proxy-cred");
      expect(screen.queryByText("maven-cred")).toBeNull();
      expect(screen.queryByText("source-cred")).toBeNull();
    });
  });

  it.each([
    ["retries only the failed proxy", false, "https", "new-https"],
    ["keeps a revert saveable after partial success", true, "http", "old-http"],
  ] as const)("%s", async (_, revertWhileSaving, retryKind, retryHost) => {
    const failure = deferredResponse();
    let failHttps = true;
    const { updates, notify } = renderProxySettings(async ({ kind }) => {
      if (kind === "https" && failHttps) {
        await failure.promise;
        failHttps = false;
        return 500;
      }
      return 204;
    });
    const httpHost = await screen.findByLabelText("HTTP proxy host *");
    const httpsHost = screen.getByLabelText("HTTPS proxy host *");
    const submit = screen.getByRole("button", { name: "submit" });
    changeHost(httpHost, "new-http");
    changeHost(httpsHost, "new-https");
    await waitFor(() => expect(submit).toBeEnabled());

    fireEvent.click(submit);
    try {
      await waitFor(() => expect(updates).toHaveLength(2));
      if (revertWhileSaving) {
        changeHost(httpHost, "old-http");
        changeHost(httpsHost, "old-https");
      }
      expect(submit).toBeDisabled();
      expect(notify).not.toHaveBeenCalled();
    } finally {
      failure.release();
    }

    await waitFor(() => expect(submit).toBeEnabled());
    expect(notify.mock.calls).toEqual([
      [expect.objectContaining({ variant: "danger" })],
    ]);
    fireEvent.click(submit);
    await waitFor(() => expect(notify).toHaveBeenCalledTimes(2));
    expect(notify).toHaveBeenLastCalledWith(
      expect.objectContaining({ variant: "success" })
    );
    expect(updates.slice(2)).toEqual([
      expect.objectContaining({ kind: retryKind, host: retryHost }),
    ]);
    expect(submit).toBeDisabled();
  });

  it("keeps edits made during a successful save dirty", async () => {
    const pendingHttp = deferredResponse();
    const { updates, notify } = renderProxySettings(async ({ kind }) => {
      if (kind === "http") {
        await pendingHttp.promise;
      }
      return 204;
    });
    const httpHost = await screen.findByLabelText("HTTP proxy host *");
    const httpsHost = screen.getByLabelText("HTTPS proxy host *");
    const submit = screen.getByRole("button", { name: "submit" });
    changeHost(httpHost, "new-http");
    changeHost(httpsHost, "new-https");
    await waitFor(() => expect(submit).toBeEnabled());

    fireEvent.click(submit);
    try {
      await waitFor(() => expect(updates).toHaveLength(2));
      changeHost(httpHost, "edited-http");
      expect(submit).toBeDisabled();
      expect(notify).not.toHaveBeenCalled();
    } finally {
      pendingHttp.release();
    }

    await waitFor(() => expect(submit).toBeEnabled());
    expect(notify).toHaveBeenCalledTimes(1);
    expect(httpHost).toHaveValue("edited-http");
    fireEvent.click(submit);
    await waitFor(() => expect(notify).toHaveBeenCalledTimes(2));
    expect(updates.slice(2)).toEqual([
      expect.objectContaining({ kind: "http", host: "edited-http" }),
    ]);
    expect(submit).toBeDisabled();
  });
});
