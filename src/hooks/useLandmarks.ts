import { useEffect, useState } from 'react';
import { landmarksNear } from '../tower/landmarks';
import { loadLandmark } from '../tower/sprites';

/** 이 높이의 탑 옆에 설 그림만 불러온다. 다 끝나면 true. */
export function useLandmarks(stackCm: number, night: boolean): boolean {
  const count = landmarksNear(stackCm).length;
  const [done, setDone] = useState(0);
  useEffect(() => {
    let gone = false;
    void Promise.all(landmarksNear(stackCm).map((art) => loadLandmark(art, night))).then(() => {
      if (!gone) setDone(count);
    });
    return () => {
      gone = true;
    };
  }, [stackCm, count, night]);
  return done >= count;
}
