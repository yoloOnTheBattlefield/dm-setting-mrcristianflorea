import { useState } from "react";
import { CheckCircle2, Copy, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useFathomStatus, useConnectFathom, useDisconnectFathom } from "@/hooks/useFathom";

/**
 * Pasted into Claude (with browser access) so it can fetch the key for the
 * user. The webhook is registered by the CRM on connect, so the prompt tells
 * Claude not to create one by hand — that would deliver every call twice.
 */
export const FATHOM_SETUP_PROMPT = `Help me get a Fathom API key so I can connect Fathom to my CRM. Use the browser to do the clicking for me.

1. Go to https://fathom.video and make sure I'm logged in. If you see a login screen, stop and ask me to log in. Don't type a password yourself.
2. Use the Fathom account that records the sales calls. The key only sees recordings from the account that creates it. If I'm logged into a different account, tell me before you go on.
3. Open Settings (from the profile/avatar menu) and go to "API Access".
4. Create a new API key. If Fathom asks for a name, call it "Quddify CRM".
5. Copy the key. Fathom may show it only once, so get it before you leave the page.
6. Don't create a webhook in Fathom. The CRM registers its own webhook when I paste the key, and a second one would send every call twice.
7. Reply with only the API key in a code block, plus a one-line note on which Fathom account (email) it belongs to. Don't paste the key anywhere else, don't save it to a file, and don't share it with any other site.

If something on the page doesn't match these steps (menus renamed or moved, or API access needs a plan upgrade), stop and tell me what you see instead of guessing.`;

function errorMessage(err: unknown, fallback: string) {
  return err instanceof Error ? err.message : fallback;
}

export default function FathomCard() {
  const { toast } = useToast();
  const { data: status, isLoading } = useFathomStatus();
  const connect = useConnectFathom();
  const disconnect = useDisconnectFathom();
  const [apiKey, setApiKey] = useState("");

  const connected = !!status?.connected;

  async function handleConnect() {
    try {
      await connect.mutateAsync({ api_key: apiKey.trim() });
      setApiKey("");
      toast({ title: "Fathom connected", description: "New call recordings will attach to their leads." });
    } catch (err) {
      toast({
        title: "Could not connect Fathom",
        description: errorMessage(err, "Check the API key and try again."),
        variant: "destructive",
      });
    }
  }

  async function handleCopyPrompt() {
    try {
      await navigator.clipboard.writeText(FATHOM_SETUP_PROMPT);
      toast({
        title: "Prompt copied",
        description: "Paste it into Claude with browser access. It returns the API key to paste here.",
      });
    } catch {
      toast({ title: "Could not copy the prompt", variant: "destructive" });
    }
  }

  async function handleDisconnect() {
    try {
      await disconnect.mutateAsync();
      toast({ title: "Fathom disconnected" });
    } catch (err) {
      toast({
        title: "Could not disconnect Fathom",
        description: errorMessage(err, "Try again."),
        variant: "destructive",
      });
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Fathom</CardTitle>
          {connected ? (
            <Badge className="gap-1 border-green-500/30 bg-green-500/15 text-green-500">
              <CheckCircle2 className="h-3 w-3" />
              Connected
            </Badge>
          ) : (
            <Badge variant="outline" className="text-muted-foreground gap-1">
              Not Connected
            </Badge>
          )}
        </div>
        <CardDescription>
          Call recordings and their AI summaries attach to the lead automatically, matched by the
          invitee's email.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3">
        {isLoading ? (
          <div className="text-muted-foreground flex items-center gap-2 text-sm">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading…
          </div>
        ) : connected ? (
          <>
            <p className="text-muted-foreground text-xs">
              {status?.recordings_attached ?? 0} recording
              {status?.recordings_attached === 1 ? "" : "s"} attached so far.
            </p>
            <Button
              onClick={handleDisconnect}
              className="w-full"
              variant="outline"
              disabled={disconnect.isPending}
            >
              {disconnect.isPending && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              Disconnect Fathom
            </Button>
          </>
        ) : (
          <>
            <Button onClick={handleCopyPrompt} className="w-full" variant="secondary">
              <Copy className="mr-1.5 h-3.5 w-3.5" />
              Copy setup prompt for Claude
            </Button>
            <p className="text-muted-foreground text-xs">
              Paste it into Claude with browser access. It creates the key in Fathom and hands it
              back to you.
            </p>
            <div className="space-y-2">
              <Label htmlFor="fathom-key">API key</Label>
              <Input
                id="fathom-key"
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Fathom → Settings → API Access"
              />
            </div>
            <Button
              onClick={handleConnect}
              className="w-full"
              disabled={connect.isPending || !apiKey.trim()}
            >
              {connect.isPending && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              Connect Fathom
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
