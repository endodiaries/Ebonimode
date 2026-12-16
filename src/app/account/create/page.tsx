import type { Metadata } from "next";
import { SignUpForm } from "@/components/account/AuthForms";
import { AuthShell } from "@/components/account/AuthShell";

export const metadata: Metadata = {
  title: "Create an account",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <AuthShell tab="create" title="Create an account" deck="Welcome to Ebonímode.">
      <SignUpForm />
    </AuthShell>
  );
}
