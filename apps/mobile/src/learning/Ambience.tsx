import React, { useEffect } from 'react';
import { useAudioPlayer } from 'expo-audio';
import { useAstewristStore, selectTopAlert } from '../store/useAstewristStore';
const sounds = {
  Rain: require('../../assets/audio/rain.mp3'),
  Café: require('../../assets/audio/cafe.mp3'),
  'Brown noise': require('../../assets/audio/brown.mp3'),
};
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
    if (playing) player.play();
    else player.pause();
  }, [player, playing]);
  return null;
}
