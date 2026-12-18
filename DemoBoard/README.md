# DemoBoard

Next.js 16 (App Router) + TypeScript + shadcn/ui 로 만든 데모 게시판입니다.
아이디/비밀번호만으로 회원가입하고 로그인해서 사용합니다.

## 실행

```bash
npm install
cp .env.example .env.local   # SESSION_SECRET 값을 임의의 긴 문자열로 변경
npm run dev
```

http://localhost:3000 접속 → 로그인하지 않은 상태면 `/login` 으로 이동합니다.

## 기능

- 회원가입 (`/signup`): 아이디(영문/숫자/_ 4~20자), 비밀번호(6자 이상), 비밀번호 확인
- 로그인 (`/login`) / 로그아웃
- 게시판 (`/board`): 글 목록, 작성, 상세 보기, 본인 글 수정·삭제

## 구조

| 경로 | 설명 |
| --- | --- |
| `src/proxy.ts` | 로그인하지 않은 요청을 `/login` 으로 리다이렉트 |
| `src/lib/session.ts` | JWT(jose) 서명 쿠키 기반 세션 생성/검증/삭제 |
| `src/lib/dal.ts` | 현재 사용자 조회 (`getCurrentUser`, `requireUser`) |
| `src/lib/db.ts` | 파일 기반 저장소 (`data/db.json`) – 사용자·게시글 |
| `src/lib/definitions.ts` | zod 입력 검증 스키마 |
| `src/app/actions/` | 서버 액션 (회원가입, 로그인, 게시글 CRUD) |
| `src/components/ui/` | shadcn 컴포넌트 |

비밀번호는 bcrypt로 해시해 저장합니다. 데이터는 `data/db.json` 파일에 저장되며,
데모용이므로 실제 서비스에서는 DB(PostgreSQL, SQLite 등)로 교체하세요.
