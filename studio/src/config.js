// The plan, in meters. Front (-z) is the slider, the balcony and the ocean. Back (+z) is the hallway, bath and entry door.
// Left (-x) is the long wall with the Murphy bed and TV. Right (+x) is the kitchen wall.
export const PI = Math.PI, DEG = PI / 180;
export const W = 4.868, D = 6.893, H = 2.6, T = 0.14, TI = 0.1;
export const X0 = -W / 2, X1 = W / 2, Z0 = -D / 2, Z1 = D / 2;
export const HX = -1.083, ZE = Z1 + 2.55;
export const GY = -0.3; // outside ground level
export const ROOM = { x0: X0, x1: X1, z0: Z0, z1: Z1 };
export const HALL = { x0: X0, x1: HX, z0: Z1, z1: ZE };
export const BAL = { x0: X0, x1: X1, z0: Z0 - 1.22, z1: Z0 };
export const KIT = { x0: X1 - 0.64, x1: X1, z0: Z0, z1: 1.808 };
export const CLOSET = { x0: HX, x1: HX + 0.62, z0: Z1 + 1.25, z1: ZE };
export const UTIL = { x0: 0.15, x1: 0.95, z0: Z1, z1: Z1 + 0.9 };
export const SL = [-0.228, 1.482, 0, 2.25];      // slider opening: x0, x1, y0, y1
export const DOOR = [-2.257, -1.254];             // entry door on the end wall
export const BD = [Z1 + 0.2, Z1 + 1.0];           // bathroom door on the hallway wall
// Wall cut heights. Far walls stay tall so they catch light; near walls drop so you can see in.
export const CUT = { left: 2.6, front: 1.5, rightKit: 1.12, right: 0.42, back: 0.42 };
export const PAPER = '#F6F3EC', INK = '#1C1B19', RED = '#A8382C';
export const ASSET = (typeof window !== 'undefined' && window.STUDIO_ASSETS) || 'studio/';
