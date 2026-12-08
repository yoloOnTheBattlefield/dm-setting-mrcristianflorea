import { Fragment, useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight, ExternalLink, Video } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLeadRecordings, type CallRecording } from "@/hooks/useFathom";

function safeHref(url: string) {
  return /^https?:\/\//i.test(url) ? url : null;
}

/** Inline markdown: **bold** and [text](https://…) links. Everything else is text. */
function renderInline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const pattern = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = pattern.exec(text))) {
    if (match.index > last) out.push(text.slice(last, match.index));
    if (match[1] !== undefined) {
      out.push(<strong key={key++}>{match[1]}</strong>);
    } else {
      const href = safeHref(match[3]);
      out.push(
        href ? (
          <a key={key++} href={href} target="_blank" rel="noopener noreferrer" className="text-primary underline-offset-2 hover:underline">
            {match[2]}
          </a>
        ) : (
          <Fragment key={key++}>{match[2]}</Fragment>
        ),
      );
    }
    last = pattern.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Renders the small subset of markdown Fathom summaries use. */
export function SummaryMarkdown({ markdown }: { markdown: string }) {
  return (
    <div className="space-y-1 text-xs leading-relaxed" data-testid="fathom-summary">
      {markdown.split("\n").map((raw, i) => {
        const line = raw.trimEnd();
        if (!line.trim()) return null;
        const heading = line.match(/^#{1,6}\s+(.*)$/);
        if (heading) {
          return (
            <p key={i} className="pt-1 font-semibold">
              {renderInline(heading[1])}
            </p>
          );
        }
        const bullet = line.match(/^(\s*)[-*]\s+(.*)$/);
        if (bullet) {
          return (
            <p key={i} className="flex gap-1.5" style={{ paddingLeft: `${bullet[1].length * 6}px` }}>
              <span className="text-muted-foreground">•</span>
              <span>{renderInline(bullet[2])}</span>
            </p>
          );
        }
        return <p key={i}>{renderInline(line)}</p>;
      })}
    </div>
  );
}

function RecordingRow({ recording }: { recording: CallRecording }) {
  const [open, setOpen] = useState(false);
  const href = safeHref(recording.fathom_share_url || recording.fathom_recording_url || "");
  const when = new Date(recording.fathom_recorded_at || recording.booking_date);

  return (
    <div className="rounded-md border p-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{recording.fathom_title || "Call recording"}</p>
          <p className="text-muted-foreground text-xs">
            {when.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
          </p>
        </div>
        {href && (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary inline-flex shrink-0 items-center gap-1 text-xs font-medium hover:underline"
          >
            Watch <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
      {recording.fathom_summary && (
        <div className="mt-2">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs"
            aria-expanded={open}
          >
            {open ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
            Summary
          </button>
          {open && (
            <div className="mt-1.5">
              <SummaryMarkdown markdown={recording.fathom_summary} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function CallRecordingsCard({ leadId }: { leadId: string | undefined }) {
  const { data: recordings = [], isLoading } = useLeadRecordings(leadId);

  // Nothing to show until a recording exists — keeps the sidebar quiet for
  // leads that never got on a call.
  if (isLoading || recordings.length === 0) return null;

  return (
    <Card>
      <CardHeader className="pb-2 pt-4 px-4">
        <CardTitle className="text-muted-foreground flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
          <Video className="h-3.5 w-3.5" />
          Call recordings
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 px-4 pb-4">
        {recordings.map((r) => (
          <RecordingRow key={r._id} recording={r} />
        ))}
      </CardContent>
    </Card>
  );
}
