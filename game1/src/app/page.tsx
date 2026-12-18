import { GameCanvas } from "@/components/game-canvas";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-1 flex-col items-center justify-center gap-4 bg-gradient-to-b from-slate-950 to-slate-900 p-4">
      <h1 className="font-mono text-sm tracking-[0.4em] text-muted-foreground">
        SKY STRATA · VERTICAL SHOOTER
      </h1>
      <GameCanvas />
    </main>
  );
}
