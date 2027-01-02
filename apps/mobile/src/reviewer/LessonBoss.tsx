import { useEffect } from 'react';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { MOTION_SPRING } from '../theme/motion';
import type { Subject } from './decks';

// The same little study bot wears a different helmet in each subject.
export const bosses = {
  'COSC 90': {
    name: 'Loop Warden',
    color: '#44E3CE',
    crest: 'M35 23L23 3L51 17L69 17L97 3L85 23Z',
  },
  'COSC 95': {
    name: 'Syntax Specter',
    color: '#BF9BFF',
    crest: 'M30 25L32 7L49 17L60 3L71 17L88 7L90 25Z',
  },
  'COSC 106': {
    name: 'Pixel King',
    color: '#FFBC51',
    crest: 'M33 25V6H43V14H54V3H66V14H77V6H87V25Z',
  },
  'DCIT 60': {
    name: 'Citation Sentinel',
    color: '#74C5FF',
    crest: 'M31 22Q42 4 60 15Q78 4 89 22L60 28Z',
  },
  'GNED 09': {
    name: 'Bantay ng Akda',
    color: '#FF909B',
    crest: 'M53 26Q55 3 77 3L74 11L65 14L71 14Q65 24 53 26Z',
  },
  'ITEC 85': {
    name: 'Firewall Guardian',
    color: '#FF955D',
    crest: 'M32 19L23 4L49 16L60 6L71 16L97 4L88 19L60 30Z',
  },
  'MATH 4': { name: 'Outlier', color: '#B2E770', crest: 'M37 24V14H48V24H54V3H66V24H72V9H83V24Z' },
} satisfies Record<Subject, { name: string; color: string; crest: string }>;

const IMPACT_EASE = Easing.bezier(0.23, 1, 0.32, 1);
const RECOIL_SPRING = { stiffness: 380, damping: 20, mass: 0.8 } as const;

export function LessonBoss({
  course,
  size = 88,
  state = 'ready',
}: {
  course: Subject;
  size?: number;
  state?: 'ready' | 'hit' | 'attack' | 'defeated';
}) {
  const { color, crest } = bosses[course];
  const reduced = Boolean(useReducedMotion());
  const hit = state === 'hit' || state === 'defeated';

  const translateX = useSharedValue(0);
  const rotateDeg = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    cancelAnimation(translateX);
    cancelAnimation(rotateDeg);
    cancelAnimation(scale);

    if (reduced) {
      translateX.set(0);
      rotateDeg.set(0);
      scale.set(1);
      return;
    }

    if (state === 'ready') {
      translateX.set(withSpring(0, MOTION_SPRING.tactile));
      rotateDeg.set(withSpring(0, MOTION_SPRING.tactile));
      scale.set(withSpring(1, MOTION_SPRING.tactile));
      return;
    }

    if (state === 'hit' || state === 'defeated') {
      const kickX = state === 'defeated' ? 8 : 6;
      const kickDeg = state === 'defeated' ? 12 : 9;
      scale.set(1);
      translateX.set(
        withSequence(
          withTiming(kickX, { duration: 75, easing: IMPACT_EASE }),
          withSpring(0, RECOIL_SPRING),
        ),
      );
      rotateDeg.set(
        withSequence(
          withTiming(kickDeg, { duration: 75, easing: IMPACT_EASE }),
          withSpring(0, RECOIL_SPRING),
        ),
      );
      return;
    }

    // Boss lunge on player miss.
    translateX.set(0);
    rotateDeg.set(0);
    scale.set(
      withSequence(
        withTiming(1.13, { duration: 80, easing: IMPACT_EASE }),
        withSpring(1, MOTION_SPRING.tactile),
      ),
    );
  }, [state, reduced, translateX, rotateDeg, scale]);

  useEffect(() => {
    return () => {
      cancelAnimation(translateX);
      cancelAnimation(rotateDeg);
      cancelAnimation(scale);
    };
  }, [translateX, rotateDeg, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.get() },
      { rotate: `${rotateDeg.get()}deg` },
      { scale: scale.get() },
    ],
  }));

  return (
    <Animated.View accessible={false} style={animatedStyle}>
      <Svg width={size} height={size} viewBox="0 0 120 120" aria-hidden>
        <Ellipse cx={60} cy={109} rx={30} ry={5} fill={color} opacity={0.21} />
        <G stroke="#081732" strokeWidth={3} strokeLinejoin="round">
          <Path fill="#294680" d="M35 65H85L78 92L60 101L42 92Z" />
          <Path fill={color} d="M46 75L60 81L74 75L71 86L60 92L49 86Z" />
          <Path
            fill="#5979B1"
            d="M9 42L23 34L29 64L14 69L9 61ZM111 42L97 34L91 64L106 69L111 61Z"
          />
          <Path fill="#E1EEFF" d="M19 47Q19 15 60 15Q101 15 101 47V60Q101 79 60 79Q19 79 19 60Z" />
          <Path fill={color} d={crest} />
          <Rect x={26} y={36} width={68} height={34} rx={16} fill="#142955" />
          <Path fill={color} d="M12 78L27 73L33 84L23 96L10 91ZM108 78L93 73L87 84L97 96L110 91Z" />
        </G>
        <G stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path
            d={
              hit
                ? 'M39 47L49 57M49 47L39 57M71 47L81 57M81 47L71 57'
                : state === 'attack'
                  ? 'M38 48L50 55M70 55L82 48'
                  : 'M44 48V56M76 48V56'
            }
          />
        </G>
        <Circle cx={60} cy={87} r={3} fill="#FFFFFF" />
        <Path
          d="M35 29Q39 25 46 25"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth={4}
          strokeLinecap="round"
        />
      </Svg>
    </Animated.View>
  );
}
