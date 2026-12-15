import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { playSound } from '../sound/sounds';

const STORAGE_KEY = '@ludo-extreme/settings';
const defaults = { playerName: 'Player', haptics: true, sound: true, music: true, difficulty: 'Extreme' };

const SettingsContext = createContext({ settings: defaults, updateSettings: () => {}, loaded: false });

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(defaults);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) setSettings((current) => ({ ...current, ...JSON.parse(raw) }));
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const updateSettings = useCallback((patch) => {
    setSettings((current) => {
      const next = { ...current, ...patch };
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo(() => ({ settings, updateSettings, loaded }), [settings, updateSettings, loaded]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export const useSettings = () => useContext(SettingsContext);

export function useFeedback() {
  const { settings } = useSettings();
  return useCallback((kind) => {
    if (!settings.haptics) return;
    const action = kind === 'light'
      ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
      : kind === 'bad'
        ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
        : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    action.catch(() => {});
  }, [settings.haptics]);
}

export function useSound() {
  const { settings } = useSettings();
  return useCallback((name) => {
    if (settings.sound) playSound(name);
  }, [settings.sound]);
}
