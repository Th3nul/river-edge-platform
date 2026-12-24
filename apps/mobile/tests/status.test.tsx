import { checkMobileStatus } from "../src/lib/status";
import { environment } from "../src/config/environment";

jest.mock("../src/config/environment", () => ({ environment: {} }));

test("a disconnected mobile check makes no request", async () => {
  const transport = jest.fn();
  expect(await checkMobileStatus(undefined, transport)).toBeNull();
  expect(transport).not.toHaveBeenCalled();
});

test("explicit mobile diagnostics use the configured origin and never replay", async () => {
  const transport = jest.fn().mockRejectedValue(new Error("private"));
  Object.assign(environment, { apiOrigin: "http://10.0.2.2:8082" });
  try {
    expect(await checkMobileStatus(undefined, transport)).toEqual({ ok: false, error: { kind: "network" } });
    expect(transport).toHaveBeenCalledTimes(1);
    expect(transport).toHaveBeenCalledWith("http://10.0.2.2:8082/api/v1/status",
      expect.objectContaining({ method: "GET", credentials: "omit", headers: { Accept: "application/json" } }));
  } finally {
    Object.assign(environment, { apiOrigin: undefined });
  }
});
