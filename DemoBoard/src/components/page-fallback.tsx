import { Card, CardContent } from "@/components/ui/card";

export function PageFallback() {
  return (
    <Card>
      <CardContent className="flex flex-col gap-3 py-6">
        <div className="h-6 w-1/3 animate-pulse rounded bg-muted" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
      </CardContent>
    </Card>
  );
}
