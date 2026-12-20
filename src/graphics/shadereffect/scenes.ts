// Canvas 2D versions of the QML scenes in demo.ts, used as the preview's textures.

function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  draw(cv.getContext('2d')!);
  return cv;
}

const circle = (c: CanvasRenderingContext2D, x: number, y: number, d: number, color: string) => {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x + d / 2, y + d / 2, d / 2, 0, Math.PI * 2);
  c.fill();
};

function sky(c: CanvasRenderingContext2D, a: string, b: string) {
  const g = c.createLinearGradient(0, 0, 0, 400);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  c.fillStyle = g;
  c.fillRect(0, 0, 640, 400);
}

export const photo = () =>
  canvas(640, 400, (c) => {
    sky(c, '#ff9a62', '#7b4bd6');
    circle(c, 400, 40, 150, '#ffd36b');
    circle(c, -120, 230, 520, '#2f6b4f');
    circle(c, 260, 280, 560, '#24563f');
  });

export const night = () =>
  canvas(640, 400, (c) => {
    sky(c, '#0b1030', '#2a1f5c');
    for (let i = 0; i < 40; i++) circle(c, (i * 157) % 640, (i * 71) % 230, 3, '#ffffff');
    circle(c, 400, 40, 150, '#e8ecf5');
    circle(c, -120, 230, 520, '#16302a');
    circle(c, 260, 280, 560, '#10241f');
  });

const FONT = "'Segoe UI', system-ui, sans-serif";

export const flag = () =>
  canvas(320, 200, (c) => {
    c.fillStyle = '#41cd52'; c.fillRect(0, 0, 320, 67);
    c.fillStyle = '#ffffff'; c.fillRect(0, 67, 320, 66);
    c.fillStyle = '#1d2530'; c.fillRect(0, 133, 320, 67);
    c.fillStyle = '#1d2530';
    c.font = `bold 64px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('Qt', 160, 102);
  });

export const card = () =>
  canvas(640, 400, (c) => {
    c.fillStyle = '#eef1f5';
    c.fillRect(0, 0, 640, 400);
    const g = c.createLinearGradient(120, 0, 520, 0);
    g.addColorStop(0, '#2b6fd6');
    g.addColorStop(1, '#7b4bd6');
    c.fillStyle = g;
    c.beginPath();
    c.roundRect(120, 80, 400, 240, 20);
    c.fill();
    c.textBaseline = 'top';
    c.fillStyle = '#fff';
    c.font = `bold 22px ${FONT}`;
    c.fillText('Qt Bank', 148, 106);
    c.fillStyle = '#f5b544';
    c.beginPath();
    c.roundRect(148, 150, 52, 38, 6);
    c.fill();
    c.fillStyle = '#fff';
    c.font = "bold 30px 'Courier New', monospace";
    c.fillText('4242  4242  4242  4242', 148, 206);
    c.fillStyle = '#dfe6f5';
    c.font = `18px ${FONT}`;
    c.fillText('ADA KING', 148, 272);
    c.fillText('08/29', 420, 272);
  });
