import React, { useEffect } from 'react';
import type { BackgroundSound } from '@astewrist/core';
import { useAudioPlayer } from 'expo-audio';
import { useAstewristStore, selectTopAlert } from '../store/useAstewristStore';
const sounds = {
  Rain: require('../../assets/audio/ambience/rain.mp3'),
  Ocean: require('../../assets/audio/ambience/ocean.mp3'),
  Forest: require('../../assets/audio/ambience/forest.mp3'),
  Stream: require('../../assets/audio/ambience/stream.mp3'),
  Campfire: require('../../assets/audio/ambience/campfire.mp3'),
  Café: require('../../assets/audio/ambience/cafe.mp3'),
  'Brown noise': require('../../assets/audio/ambience/brown.mp3'),
  'Pink noise': require('../../assets/audio/ambience/pink_noise.mp3'),
  'White noise': require('../../assets/audio/ambience/white_noise.mp3'),
} satisfies Record<BackgroundSound, unknown>;
export function Ambience() {
  const sound = useAstewristStore((s) => s.session.config?.sound);
  const playing = useAstewristStore(
    (s) =>
      s.session.status === 'active' &&
      !s.session.breakSec &&
      !selectTopAlert(s) &&
      s.session.config?.mode !== 'lab_exam',
  );
  return sound ? <Loop sound={sound} playing={playing} /> : null;
}
function Loop({ sound, playing }: { sound: keyof typeof sounds; playing: boolean }) {
  const player = useAudioPlayer(sounds[sound]);
  useEffect(() => {
    player.loop = true;
    player.volume = 0.5;
    if (playing) {
      try {
        player.play();
      } catch {
        // Playback is unlocked from the session-start button on web.
      }
    } else {
      try {
        player.pause();
      } catch {
        // Ignore teardown race
      }
    }
  }, [player, playing]);
  useEffect(
    () => () => {
      try {
        player.pause();
      } catch {
        // Ignore player already released on unmount
      }
    },
    [player],
  );
  return null;
}
