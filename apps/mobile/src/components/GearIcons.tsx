import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import type { GearPreset, SessionMode } from '@astewrist/core';

export function getGearIconName(icon: string): keyof typeof Ionicons.glyphMap {
  switch (icon) {
    case 'laptop':
      return 'laptop-outline';
    case 'charger':
      return 'flash-outline';
    case 'usb_ssd':
      return 'hardware-chip-outline';
    case 'bag':
      return 'briefcase-outline';
    case 'id_keys':
      return 'key-outline';
    case 'tumbler':
      return 'cafe-outline';
    case 'dongle':
      return 'git-network-outline';
    case 'arduino':
      return 'construct-outline';
    default:
      return 'pricetag-outline';
  }
}

export function getModeIconName(mode: SessionMode): keyof typeof Ionicons.glyphMap {
  switch (mode) {
    case 'deep_work':
      return 'code-slash-outline';
    case 'lab_exam':
      return 'school-outline';
    case 'hackathon_overnight':
      return 'moon-outline';
    case 'build_ml_watch':
      return 'terminal-outline';
  }
}

export const GEAR_PRESETS: Array<{
  preset: GearPreset;
  label: string;
  defaultName: string;
  icon: string;
}> = [
  { preset: 'laptop', label: 'Laptop', defaultName: 'Laptop', icon: 'laptop' },
  { preset: 'charger', label: 'Charger', defaultName: '65W Charger', icon: 'charger' },
  { preset: 'usb_ssd', label: 'USB / SSD', defaultName: 'NVMe SSD', icon: 'usb_ssd' },
  { preset: 'bag', label: 'Bag', defaultName: 'Backpack', icon: 'bag' },
  { preset: 'id_keys', label: 'ID / Keys', defaultName: 'Student ID & Keys', icon: 'id_keys' },
  { preset: 'custom', label: 'Custom', defaultName: 'Tumbler', icon: 'tumbler' },
];

export const CUSTOM_ICON_CHOICES: Array<{ id: string; label: string }> = [
  { id: 'laptop', label: 'Laptop' },
  { id: 'charger', label: 'Charger' },
  { id: 'usb_ssd', label: 'SSD' },
  { id: 'bag', label: 'Bag' },
  { id: 'id_keys', label: 'ID/Keys' },
  { id: 'tumbler', label: 'Tumbler' },
  { id: 'dongle', label: 'Dongle' },
  { id: 'arduino', label: 'Kit' },
];

export function GearIcon({
  icon,
  size = 18,
  color,
}: {
  icon: string;
  size?: number;
  color: string;
}) {
  return <Ionicons name={getGearIconName(icon)} size={size} color={color} />;
}
