import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { API_URL, apiGet, apiPost, apiDelete } from "@/lib/api";

export interface FathomStatus {
  connected: boolean;
  /** Whether a key is stored. The key itself is never returned. */
  has_api_key: boolean;
  webhook_registered: boolean;
  webhook_url: string;
  connected_at: string | null;
  recordings_attached: number;
}

/** A booking that has a Fathom recording attached. */
export interface CallRecording {
  _id: string;
  booking_date: string;
  status: "scheduled" | "completed" | "no_show" | "cancelled";
  contact_name?: string;
  fathom_recording_url: string | null;
  fathom_share_url?: string | null;
  fathom_title?: string | null;
  fathom_summary?: string | null;
  fathom_recorded_at?: string | null;
}

const BASE = `${API_URL}/api/fathom`;

export function useFathomStatus() {
  return useQuery({
    queryKey: ["fathom", "status"],
    queryFn: () => apiGet<FathomStatus>(`${BASE}/status`),
  });
}

export function useConnectFathom() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { api_key: string }) =>
      apiPost<{ success: boolean; webhook_registered: boolean }>(`${BASE}/connect`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["fathom"] }),
  });
}

export function useDisconnectFathom() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiDelete<{ success: boolean }>(BASE),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["fathom"] }),
  });
}

/** The lead's bookings that carry a Fathom recording, newest first. */
export function useLeadRecordings(leadId: string | undefined) {
  return useQuery({
    queryKey: ["fathom", "recordings", leadId],
    enabled: !!leadId,
    queryFn: async () => {
      const res = await apiGet<{ bookings: CallRecording[] }>(
        `${API_URL}/api/bookings?lead_id=${leadId}&sort=booking_date&limit=50`,
      );
      return res.bookings
        .filter((b) => !!b.fathom_recording_url)
        .sort(
          (a, b) =>
            new Date(b.fathom_recorded_at || b.booking_date).getTime() -
            new Date(a.fathom_recorded_at || a.booking_date).getTime(),
        );
    },
  });
}
