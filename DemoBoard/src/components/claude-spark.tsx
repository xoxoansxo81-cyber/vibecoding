import { cn } from "@/lib/utils";

/**
 * Claude 스타일의 주황색 스파크(별 모양) 아이콘. 천천히 회전하고 숨쉬듯 커졌다 작아진다.
 * 직접 그린 SVG이며 공식 로고 파일이 아니다.
 */
const RAYS = Array.from({ length: 12 }, (_, i) => ({
  angle: i * 30,
  length: i % 2 === 0 ? 10 : 7,
}));

export function ClaudeSpark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="-12 -12 24 24"
      role="img"
      aria-label="Claude Code"
      className={cn("claude-spark text-[#D97757]", className)}
    >
      <g className="claude-spark-rays">
        {RAYS.map(({ angle, length }) => (
          <line
            key={angle}
            x1={0}
            y1={-2}
            x2={0}
            y2={-length}
            stroke="currentColor"
            strokeWidth={2.4}
            strokeLinecap="round"
            transform={`rotate(${angle})`}
          />
        ))}
        <circle r={2.6} fill="currentColor" />
      </g>
    </svg>
  );
}
