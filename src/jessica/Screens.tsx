import {useEffect, useState, type ReactNode} from 'react';
import {cancelRender, useDelayRender} from 'remotion';
import {readyScreens} from './props';

/** Waits for the real product pictures and the brand typeface, which things in the scenes are printed with */
export const Screens: React.FC<{readonly children: ReactNode}> = ({children}) => {
  const {delayRender, continueRender} = useDelayRender();
  const [hold] = useState(() => delayRender('Loading product pictures'));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    readyScreens().then(() => setReady(true), cancelRender);
  }, []);
  // Only once the picture underneath has been drawn
  useEffect(() => {
    if (ready) continueRender(hold);
  }, [ready, continueRender, hold]);
  return ready ? children : null;
};
