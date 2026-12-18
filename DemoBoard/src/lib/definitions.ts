import * as z from "zod";

export const AuthSchema = z.object({
  username: z
    .string()
    .trim()
    .min(4, { error: "아이디는 4자 이상이어야 합니다." })
    .max(20, { error: "아이디는 20자 이하여야 합니다." })
    .regex(/^[a-zA-Z0-9_]+$/, {
      error: "아이디는 영문, 숫자, 밑줄(_)만 사용할 수 있습니다.",
    }),
  password: z
    .string()
    .min(6, { error: "비밀번호는 6자 이상이어야 합니다." })
    .max(64, { error: "비밀번호는 64자 이하여야 합니다." }),
});

export const SignupSchema = AuthSchema.extend({
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  error: "비밀번호가 일치하지 않습니다.",
  path: ["confirmPassword"],
});

export const PostSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, { error: "제목을 입력하세요." })
    .max(100, { error: "제목은 100자 이하여야 합니다." }),
  content: z
    .string()
    .trim()
    .min(1, { error: "내용을 입력하세요." })
    .max(5000, { error: "내용은 5000자 이하여야 합니다." }),
});

export type FormState =
  | {
      errors?: Record<string, string[] | undefined>;
      message?: string;
      values?: Record<string, string>;
    }
  | undefined;

export type SessionPayload = {
  userId: string;
  username: string;
  expiresAt: Date;
};
