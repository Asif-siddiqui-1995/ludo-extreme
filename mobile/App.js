import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/navigation/AppNavigator';
import { SettingsProvider } from './src/settings/SettingsContext';
import MusicController from './src/components/MusicController';

export default function App() {
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <StatusBar style="light" />
        <MusicController />
        <AppNavigator />
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
