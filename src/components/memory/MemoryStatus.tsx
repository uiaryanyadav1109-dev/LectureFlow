import { Brain, CheckCircle2, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface MemoryStatusProps {
  connected: boolean;
  spaceId: string;
  totalMemories: number | null;
  statusMessage: string | null;
}

export function MemoryStatus({
  connected,
  spaceId,
  totalMemories,
  statusMessage,
}: MemoryStatusProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
            <span>Geniffy Connection</span>
            {connected ? (
              <CheckCircle2 className="h-4 w-4 text-[#22C55E]" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-[#F59E0B]" />
            )}
          </div>
        </CardHeader>
        <CardContent>
          <Badge variant={connected ? "success" : "warning"}>
            {connected ? "Connected" : "Unavailable"}
          </Badge>
          {statusMessage && (
            <p className="mt-2 text-xs text-[#A1A1AA]">{statusMessage}</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
            <span>Isolated Space</span>
            <Brain className="h-4 w-4 text-[#A3E635]" />
          </div>
        </CardHeader>
        <CardContent>
          <p className="truncate font-mono text-xs text-[#FAFAFA]" title={spaceId}>
            {spaceId}
          </p>
          <p className="mt-1 text-xs text-[#A1A1AA]">Scoped strictly to your account</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-medium text-[#A1A1AA]">
            Stored Memories
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-[#FAFAFA]">
            {totalMemories !== null ? totalMemories : "—"}
          </div>
          <p className="mt-1 text-xs text-[#A1A1AA]">
            Explicit statements &amp; verified outcomes
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
