"use client";
import { SignIn } from '@clerk/nextjs';
import AuthScreen, { authElements } from '@/components/AuthScreen';
import { useClerkAppearance } from '@/components/clerkTheme';

export default function Page() {
  const appearance = useClerkAppearance(authElements);
  return (
    <AuthScreen title="Sign in to continue your interview prep">
      <SignIn appearance={appearance} />
    </AuthScreen>
  );
}
