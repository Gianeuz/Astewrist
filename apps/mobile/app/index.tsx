import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useAstewristStore } from '../src/store/useAstewristStore';

export default function IndexGate() {
  const router = useRouter();
  const canUseApp = useAstewristStore((s) => !!s.cloudUserId || s.guestMode);
  const onboarded = useAstewristStore((s) => s.hasCompletedOnboarding);

  useEffect(() => {
    // Let the stack register the newly available routes after login or Skip.
    const frame = requestAnimationFrame(() => {
      if (!canUseApp) router.replace('/welcome');
      else router.replace(onboarded ? '/(tabs)/home' : '/(onboarding)/intro');
    });
    return () => cancelAnimationFrame(frame);
  }, [canUseApp, onboarded, router]);

  return null;
}
