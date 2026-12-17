import { useReducedMotion } from 'react-native-reanimated';

// Let the native navigator keep its platform back gesture and interactive dismissal.
export const screenLayout = undefined;
export function useStackAnimation() {
  return useReducedMotion() ? ('fade' as const) : ('default' as const);
}
