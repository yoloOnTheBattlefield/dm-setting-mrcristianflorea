import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import FathomCard, { FATHOM_SETUP_PROMPT } from "./FathomCard";
import { useFathomStatus, useConnectFathom, useDisconnectFathom } from "@/hooks/useFathom";

vi.mock("@/hooks/useFathom", () => ({
  useFathomStatus: vi.fn(),
  useConnectFathom: vi.fn(),
  useDisconnectFathom: vi.fn(),
}));

const toast = vi.fn();
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast }) }));

const mockStatus = vi.mocked(useFathomStatus);
const mockConnect = vi.mocked(useConnectFathom);
const mockDisconnect = vi.mocked(useDisconnectFathom);

let connectMutate: ReturnType<typeof vi.fn>;
let disconnectMutate: ReturnType<typeof vi.fn>;

function setStatus(data: Record<string, unknown>) {
  mockStatus.mockReturnValue({ data, isLoading: false } as unknown as ReturnType<typeof useFathomStatus>);
}

beforeEach(() => {
  vi.clearAllMocks();
  connectMutate = vi.fn().mockResolvedValue({ success: true });
  disconnectMutate = vi.fn().mockResolvedValue({ success: true });
  mockConnect.mockReturnValue({ mutateAsync: connectMutate, isPending: false } as unknown as ReturnType<typeof useConnectFathom>);
  mockDisconnect.mockReturnValue({ mutateAsync: disconnectMutate, isPending: false } as unknown as ReturnType<typeof useDisconnectFathom>);
});

describe("FathomCard", () => {
  it("connects with the entered API key", async () => {
    setStatus({ connected: false, recordings_attached: 0 });
    render(<FathomCard />);

    const button = screen.getByRole("button", { name: /connect fathom/i });
    expect(button).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/api key/i), { target: { value: "  key-123  " } });
    fireEvent.click(button);

    await waitFor(() => expect(connectMutate).toHaveBeenCalledWith({ api_key: "key-123" }));
    expect(toast).toHaveBeenCalledWith(expect.objectContaining({ title: "Fathom connected" }));
  });

  it("shows the error when connecting fails", async () => {
    setStatus({ connected: false, recordings_attached: 0 });
    connectMutate.mockRejectedValue(new Error("The Fathom API key is invalid or expired."));
    render(<FathomCard />);

    fireEvent.change(screen.getByLabelText(/api key/i), { target: { value: "bad" } });
    fireEvent.click(screen.getByRole("button", { name: /connect fathom/i }));

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({ description: "The Fathom API key is invalid or expired.", variant: "destructive" }),
      ),
    );
  });

  it("copies the Claude setup prompt", async () => {
    setStatus({ connected: false, recordings_attached: 0 });
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<FathomCard />);

    fireEvent.click(screen.getByRole("button", { name: /copy setup prompt/i }));

    await waitFor(() => expect(writeText).toHaveBeenCalledWith(FATHOM_SETUP_PROMPT));
    expect(toast).toHaveBeenCalledWith(expect.objectContaining({ title: "Prompt copied" }));
    expect(FATHOM_SETUP_PROMPT).toMatch(/API Access/);
    expect(FATHOM_SETUP_PROMPT).toMatch(/Don't create a webhook/);
  });

  it("hides the setup prompt once connected", () => {
    setStatus({ connected: true, recordings_attached: 0 });
    render(<FathomCard />);
    expect(screen.queryByRole("button", { name: /copy setup prompt/i })).not.toBeInTheDocument();
  });

  it("shows the connected state and disconnects", async () => {
    setStatus({ connected: true, recordings_attached: 3 });
    render(<FathomCard />);

    expect(screen.getByText("Connected")).toBeInTheDocument();
    expect(screen.getByText(/3 recordings attached/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /disconnect fathom/i }));
    await waitFor(() => expect(disconnectMutate).toHaveBeenCalled());
  });
});
