import { useEffect, useRef } from 'react';
import { useIsFocused } from '@react-navigation/native';

// Runs an endless decoration only while its screen is in front. Screens further
// down the stack stay mounted, so without this the home screen would keep
// animating (and using the UI thread) during a match. `start` must begin the
// loops and return them.
export default function useFocusedLoop(start, enabled = true) {
  const running = useIsFocused() && enabled;
  const startRef = useRef(start);
  startRef.current = start;
  useEffect(() => {
    if (!running) return undefined;
    const loops = startRef.current();
    loops.forEach((loop) => loop.start());
    return () => loops.forEach((loop) => loop.stop());
  }, [running]);
}
