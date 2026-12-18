import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "로그인 | DemoBoard" };

export default function LoginPage() {
  return (
    <div className="flex justify-center pt-10">
      <AuthForm mode="login" />
    </div>
  );
}
