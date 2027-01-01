import { INK, type Pen } from './shared';

/** A round bomb with a fuse, standing on the ground. It is 48 wide and its middle is 24 above `floor`. */
export function bomb({ c }: Pen, x: number, floor: number) {
  const y = floor - 24;
  c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 2;
  c.beginPath(); c.arc(x, y, 24, 0, 7); c.fill(); c.stroke();
  c.beginPath(); c.roundRect(x - 8, y - 33, 16, 11, 2); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(x, y - 33); c.quadraticCurveTo(x + 4, y - 52, x + 22, y - 48); c.stroke();
}
