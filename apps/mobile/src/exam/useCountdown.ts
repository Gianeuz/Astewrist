import { useEffect, useEffectEvent, useState } from 'react';
import { AppState } from 'react-native';
import { startCountdown } from './countdown';

export function useCountdown(end: number, onExpire: () => void) {
  const [seconds, setSeconds] = useState(() => Math.max(0, Math.ceil((end - Date.now()) / 1000)));
  const expire = useEffectEvent(onExpire);
  useEffect(() => {
    const clock = startCountdown(end, setSeconds, expire);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') clock.refresh();
    });
    return () => {
      subscription.remove();
      clock.stop();
    };
  }, [end]);
  return seconds;
}
