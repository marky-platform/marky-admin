import { handlePageShow, queryClient } from "./queryClient";

const pageShow = (persisted: boolean) =>
  ({ persisted } as PageTransitionEvent);

describe("queryClient bfcache handling", () => {
  afterEach(() => jest.restoreAllMocks());

  it("invalidates every query when the page is restored from the bfcache", () => {
    const spy = jest.spyOn(queryClient, "invalidateQueries");
    handlePageShow(pageShow(true));
    expect(spy).toHaveBeenCalledWith();
  });

  it("does nothing on a normal page load", () => {
    const spy = jest.spyOn(queryClient, "invalidateQueries");
    handlePageShow(pageShow(false));
    expect(spy).not.toHaveBeenCalled();
  });

  it("is registered on window's pageshow event", () => {
    queryClient.setQueryData(["homePageData"], { business_type: "entrepreneur" });
    const event = new Event("pageshow") as PageTransitionEvent;
    Object.defineProperty(event, "persisted", { value: true });
    window.dispatchEvent(event);
    expect(queryClient.getQueryState(["homePageData"])?.isInvalidated).toBe(true);
  });
});
