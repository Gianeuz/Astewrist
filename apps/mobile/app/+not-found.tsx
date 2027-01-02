import { useEffect } from 'react';
import { Platform } from 'react-native';
import { Redirect } from 'expo-router';

export default function NotFoundScreen() {
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.getElementById('launch')?.remove();
    }
  }, []);

  return <Redirect href="/" />;
}
