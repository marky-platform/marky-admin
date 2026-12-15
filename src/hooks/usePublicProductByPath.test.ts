import { renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React from "react";
import usePublicProductByPath from "./usePublicProductByPath";
import { getPublicProductByPath } from "../services/publicService";

jest.mock("../services/publicService", () => ({
  getPublicProductByPath: jest.fn(),
}));

const mockedGet = getPublicProductByPath as jest.Mock;

const wrapper = ({ children }: { children: React.ReactNode }) =>
  React.createElement(
    QueryClientProvider,
    { client: new QueryClient() },
    children,
  );

describe("usePublicProductByPath", () => {
  beforeEach(() => mockedGet.mockReset());

  it("does not fire a request while a param is missing", () => {
    const { result } = renderHook(
      () => usePublicProductByPath("dulce-momento", undefined),
      { wrapper },
    );
    expect(result.current.fetchStatus).toBe("idle");
    expect(mockedGet).not.toHaveBeenCalled();
  });

  it("fetches by business and product path", () => {
    mockedGet.mockResolvedValue({});
    renderHook(() => usePublicProductByPath("dulce-momento", "torta-8f3k2z"), {
      wrapper,
    });
    expect(mockedGet).toHaveBeenCalledWith("dulce-momento", "torta-8f3k2z");
  });
});
