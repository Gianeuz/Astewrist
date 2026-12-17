import React from 'react';
import { Pressable, Text, TextInput, View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Rect, G, Circle } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { useAppTheme } from '../components/ui';
import { TYPE } from '../theme/tokens';
import { useJournal } from '../learning/Journal';

export const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  spaced: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  group: { gap: 12 },
  field: { borderWidth: 1, borderRadius: 12, padding: 12, fontSize: 16, minHeight: 46 },
  chip: {
    minHeight: 42,
    paddingHorizontal: 13,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    maxWidth: '100%',
  },
});
export function Copy({
  children,
  kind = 'bodyM',
  muted = false,
  color,
}: {
  children: React.ReactNode;
  kind?: keyof typeof TYPE;
  muted?: boolean;
  color?: string;
}) {
  const { colors } = useAppTheme();
  return (
    <Text
      style={[
        TYPE[kind],
        { color: color ?? (muted ? colors.textSecondary : colors.text), flexShrink: 1 },
      ]}
    >
      {children}
    </Text>
  );
}
export function Chip({
  label,
  active,
  onPress,
  icon,
  wide = false,
  disabled = false,
}: {
  label: string;
  active?: boolean;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  wide?: boolean;
  disabled?: boolean;
}) {
  const { colors: c } = useAppTheme();
  const fg = active ? c.primaryTextOn : c.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active, disabled }}
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        wide && { flexGrow: 1 },
        {
          opacity: disabled ? 0.45 : pressed ? 0.7 : 1,
          borderColor: active ? c.primary : c.borderStrong,
          backgroundColor: active ? c.primary : c.canvas,
        },
      ]}
    >
      {icon && <Ionicons name={icon} color={active ? fg : c.primary} size={17} />}
      <Copy kind="h4" color={fg}>
        {label}
      </Copy>
    </Pressable>
  );
}
export function Field({
  label,
  value,
  onChange,
  multi = false,
  number = false,
  placeholder,
  limit = 1500,
}: {
  label: string;
  value: string;
  onChange: (s: string) => void;
  multi?: boolean;
  number?: boolean;
  placeholder?: string;
  limit?: number;
}) {
  const { colors: c } = useAppTheme();
  return (
    <View style={{ gap: 6 }}>
      <Copy kind="h4">{label}</Copy>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={c.textMuted}
        keyboardType={number ? 'number-pad' : 'default'}
        autoCorrect={false}
        autoCapitalize="none"
        maxLength={limit}
        multiline={multi}
        style={[
          styles.field,
          { color: c.text, borderColor: c.borderStrong, backgroundColor: c.canvas },
          multi && { minHeight: 90, textAlignVertical: 'top' },
        ]}
      />
    </View>
  );
}
export function Bar({ value, color }: { value: number; color?: string }) {
  const { colors } = useAppTheme();
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: value }}
      style={{ height: 7, borderRadius: 6, backgroundColor: colors.border, overflow: 'hidden' }}
    >
      <View
        style={{
          height: '100%',
          width: `${Math.min(100, Math.max(0, value))}%`,
          backgroundColor: color ?? colors.primary,
          borderRadius: 6,
        }}
      />
    </View>
  );
}
export function ExamBanner() {
  const router = useRouter();
  const { data } = useJournal();
  const run = data.examAttempt;
  const label = run ? 'Resume exam' : 'Build an exam';
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={() => router.push('/exam')}
      style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
    >
      <LinearGradient
        colors={['#1344BA', '#2857DB', '#6647DB']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          borderRadius: 21,
          padding: 18,
          overflow: 'hidden',
          minHeight: 144,
          justifyContent: 'center',
        }}
      >
        <Svg
          width="118"
          height="142"
          viewBox="0 0 118 142"
          style={{ position: 'absolute', right: 0, top: 4 }}
        >
          <Circle cx="76" cy="70" r="66" fill="#FFFFFF" opacity=".07" />
          <Circle cx="76" cy="70" r="53" stroke="#B8CAFF" strokeDasharray="3 6" fill="none" />
          <G rotation="-12" origin="57,67">
            <Rect x="29" y="25" width="59" height="83" rx="9" fill="#79E4DC" />
          </G>
          <G rotation="11" origin="66,74">
            <Rect x="35" y="35" width="61" height="82" rx="10" fill="#203EAB" opacity=".5" />
            <Rect x="35" y="31" width="61" height="82" rx="10" fill="#F8FBFF" />
            <Rect x="46" y="43" width="28" height="6" rx="3" fill="#4C68EC" />
            {[59, 74, 89].map((y, i) => (
              <G key={y}>
                <Circle cx="50" cy={y} r="4" fill={i === 1 ? '#19BE9F' : '#C9D9FF'} />
                <Rect x="60" y={y - 2} width={i === 2 ? 14 : 23} height="4" rx="2" fill="#94AEEF" />
              </G>
            ))}
          </G>
          <Path
            d="M88 69L65 96H79L73 118L101 85H87Z"
            fill="#FFD35A"
            stroke="#F49832"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <Path
            d="M17 22l3 7 7 3-7 3-3 7-3-7-7-3 7-3ZM94 13l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"
            fill="#FFE889"
          />
        </Svg>
        <View style={{ width: '66%', gap: 6 }}>
          <Copy kind="h2" color="#FFF">
            {label}
          </Copy>
          <Copy color="#EDF2FF">
            {run
              ? run.paper.name + ' · ' + (run.index + 1) + ' / ' + run.paper.items.length
              : 'Mix question types, choose lessons and set your pace.'}
          </Copy>
          <View
            style={{
              alignSelf: 'flex-start',
              backgroundColor: '#FFF',
              borderRadius: 20,
              paddingHorizontal: 13,
              paddingVertical: 8,
              marginTop: 5,
              ...styles.row,
            }}
          >
            <Copy kind="h4" color="#173EA7">
              {run ? 'Continue' : 'Customize'}
            </Copy>
            <Ionicons name="arrow-forward" size={16} color="#173EA7" />
          </View>
        </View>
      </LinearGradient>
    </Pressable>
  );
}
