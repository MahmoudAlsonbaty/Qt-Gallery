// RotationAnimation's `direction`, as QQuickRotationAnimation's interpolator computes it:
// the angle travelled from `from` to `to`, in degrees (positive = clockwise on screen).

export type RotationDirection = 'Numerical' | 'Clockwise' | 'Counterclockwise' | 'Shortest';

export function rotationDelta(from: number, to: number, dir: string): number {
  let diff: number;
  switch (dir) {
    case 'Clockwise':
      diff = to - from;
      while (diff < 0) diff += 360;
      return diff;
    case 'Counterclockwise':
      diff = from - to;
      while (diff < 0) diff += 360;
      return -diff;
    case 'Shortest':
      diff = to - from;
      while (diff < -180) diff += 360;
      while (diff > 180) diff -= 360;
      return diff;
    default:
      return to - from;
  }
}
