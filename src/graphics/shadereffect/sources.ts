// The shader sources, as text. Vite inlines them at build time.
import ripple from './shaders/ripple.frag?raw';
import waveVert from './shaders/wave.vert?raw';
import waveFrag from './shaders/wave.frag?raw';
import dissolve from './shaders/dissolve.frag?raw';
import filter from './shaders/filter.frag?raw';
import pixelate from './shaders/pixelate.frag?raw';
import plasma from './shaders/plasma.frag?raw';

export const SOURCES: Record<string, string> = {
  'ripple.frag': ripple,
  'wave.vert': waveVert,
  'wave.frag': waveFrag,
  'dissolve.frag': dissolve,
  'filter.frag': filter,
  'pixelate.frag': pixelate,
  'plasma.frag': plasma,
};
