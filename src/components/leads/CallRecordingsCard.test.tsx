import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import CallRecordingsCard, { SummaryMarkdown } from "./CallRecordingsCard";
import { useLeadRecordings } from "@/hooks/useFathom";

vi.mock("@/hooks/useFathom", () => ({ useLeadRecordings: vi.fn() }));
const mockRecordings = vi.mocked(useLeadRecordings);

function setRecordings(data: unknown[], isLoading = false) {
  mockRecordings.mockReturnValue({ data, isLoading } as unknown as ReturnType<typeof useLeadRecordings>);
}

const recording = {
  _id: "b1",
  booking_date: "2026-12-08T10:00:00Z",
  status: "completed" as const,
  fathom_recording_url: "https://fathom.video/calls/1",
  fathom_share_url: "https://fathom.video/share/abc",
  fathom_title: "Strategy call with Jane",
  fathom_summary: "## Key points\n- Budget is **$5k**\n- See [clip](https://fathom.video/share/abc?t=30)",
  fathom_recorded_at: "2026-12-08T10:00:00Z",
};

describe("CallRecordingsCard", () => {
  beforeEach(() => vi.clearAllMocks());

  it("renders nothing when the lead has no recordings", () => {
    setRecordings([]);
    const { container } = render(<CallRecordingsCard leadId="l1" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders nothing while loading", () => {
    setRecordings([], true);
    const { container } = render(<CallRecordingsCard leadId="l1" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("lists recordings with a watch link to the share URL", () => {
    setRecordings([recording]);
    render(<CallRecordingsCard leadId="l1" />);
    expect(screen.getByText("Call recordings")).toBeInTheDocument();
    expect(screen.getByText("Strategy call with Jane")).toBeInTheDocument();
    const watch = screen.getByRole("link", { name: /watch/i });
    expect(watch).toHaveAttribute("href", "https://fathom.video/share/abc");
    expect(watch).toHaveAttribute("target", "_blank");
  });

  it("toggles the summary", () => {
    setRecordings([recording]);
    render(<CallRecordingsCard leadId="l1" />);
    expect(screen.queryByTestId("fathom-summary")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /summary/i }));
    expect(screen.getByTestId("fathom-summary")).toBeInTheDocument();
    expect(screen.getByText("Key points")).toBeInTheDocument();
    expect(screen.getByText("$5k").tagName).toBe("STRONG");
  });

  it("hides the summary toggle when there is no summary", () => {
    setRecordings([{ ...recording, fathom_summary: null }]);
    render(<CallRecordingsCard leadId="l1" />);
    expect(screen.queryByRole("button", { name: /summary/i })).not.toBeInTheDocument();
  });
});

describe("SummaryMarkdown", () => {
  it("only links http(s) URLs", () => {
    render(<SummaryMarkdown markdown={"[ok](https://a.com) and [bad](javascript:alert(1))"} />);
    expect(screen.getByRole("link", { name: "ok" })).toHaveAttribute("href", "https://a.com");
    expect(screen.queryByRole("link", { name: "bad" })).not.toBeInTheDocument();
    expect(screen.getByText(/bad/)).toBeInTheDocument();
  });
});
