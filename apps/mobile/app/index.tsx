import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { usePabantayStore } from '../src/store/usePabantayStore';

export default function IndexGate() {
  const router = useRouter();
  const canUseApp = usePabantayStore((s) => !!s.cloudUserId || s.guestMode);
  const onboarded = usePabantayStore((s) => s.hasCompletedOnboarding);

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
