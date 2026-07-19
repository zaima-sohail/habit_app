import { daysBetween, getLocalDateString, subtractDays } from "../dateHelpers";

describe("daysBetween", () => {
  it("returns 1 for consecutive calendar days", () => {
    expect(daysBetween("2026-07-10", "2026-07-11")).toBe(1);
  });

  it("returns correct gap when days are skipped", () => {
    expect(daysBetween("2026-07-10", "2026-07-13")).toBe(3);
  });

  it("handles month boundaries correctly", () => {
    expect(daysBetween("2026-07-31", "2026-08-01")).toBe(1);
  });

  it("handles a DST transition date correctly", () => {
    expect(daysBetween("2026-03-07", "2026-03-08")).toBe(1);
  });
});

describe("getLocalDateString", () => {
  it("returns a date in YYYY-MM-DD format", () => {
    const result = getLocalDateString("Asia/Karachi", new Date("2026-07-16T20:00:00Z"));
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("gives different local dates for different timezones at the same instant", () => {
    const utcMoment = new Date("2026-07-16T23:30:00Z");
    const karachiDate = getLocalDateString("Asia/Karachi", utcMoment); // UTC+5
    const nyDate = getLocalDateString("America/New_York", utcMoment); // UTC-4
    expect(karachiDate).not.toBe(nyDate);
  });
});

describe("subtractDays", () => {
  it("subtracts days correctly across a month boundary", () => {
    expect(subtractDays("2026-08-01", 1)).toBe("2026-07-31");
  });

  it("subtracts multiple days correctly", () => {
    expect(subtractDays("2026-07-16", 5)).toBe("2026-07-11");
  });
});