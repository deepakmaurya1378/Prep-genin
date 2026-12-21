"use client";
import { SignUp } from '@clerk/nextjs';
import AuthScreen, { authElements } from '@/components/AuthScreen';
import { useClerkAppearance } from '@/components/clerkTheme';

export default function Page() {
  const appearance = useClerkAppearance(authElements);
  return (
    <AuthScreen title="Create your account and start practising today">
      <SignUp appearance={appearance} />
    </AuthScreen>
  );
}
