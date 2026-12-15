import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useSettings } from '../settings/SettingsContext';
import { setMusicPlaying } from '../sound/sounds';

// Plays the soft background loop while the app is open and music is on.
export default function MusicController() {
  const { settings, loaded } = useSettings();
  const [appActive, setAppActive] = useState(AppState.currentState !== 'background');

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => setAppActive(state === 'active'));
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    setMusicPlaying(loaded && settings.music && appActive);
  }, [loaded, settings.music, appActive]);

  useEffect(() => () => setMusicPlaying(false), []);
  return null;
}
