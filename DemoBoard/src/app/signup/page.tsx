import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "회원가입 | DemoBoard" };

export default function SignupPage() {
  return (
    <div className="flex justify-center pt-10">
      <AuthForm mode="signup" />
    </div>
  );
}
