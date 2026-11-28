// Tuning and stage table for Wishbone Getaway v3: four stages, one route to the woods.
export const TRACK = {
  length: 1600,
  escapeX: 1600,
  lanes: [-3.2, 0, 3.2],
  laneHalfWidth: 1.6,
  startGap: 12,
};

export const STAGES = [
  { name: 'PUMPKIN PATCH', short: 'PATCH', x0: 0, x1: 400, farmerSpeed: 7.9, knifeEvery: 5.0, ground: 0xc97b2d, sky: 0xf6c98a },
  { name: 'RED BARN', short: 'BARN', x0: 400, x1: 800, farmerSpeed: 8.25, knifeEvery: 4.4, ground: 0xb0703a, sky: 0xf2b27a },
  { name: 'GRIMSBY KITCHEN', short: 'KITCHEN', x0: 800, x1: 1200, farmerSpeed: 8.5, knifeEvery: 3.8, ground: 0x8a5a34, sky: 0xe89a5a },
  { name: 'DINING HALL', short: 'DINING', x0: 1200, x1: 1600, farmerSpeed: 8.75, knifeEvery: 3.2, ground: 0x6e3f2e, sky: 0xd97e4a },
];

export const TUNING = {
  playerSpeed: 8.6,
  dashSpeed: 13.5,
  dashTime: 0.45,
  dashCooldown: 1.6,
  jumpVelocity: 8.5,
  gravity: 22,
  lives: 3,
  stumbleTime: 0.8,
  hideTime: 3.0,
  searchTime: 2.5,
  catchGap: 1.2,
  lungeGap: 4.0,
  lungeSpeed: 12.0,
  lungeTime: 0.6,
  knifeSpeed: 19,
  cornScore: 20,
  wishboneScore: 500,
  shaveScore: 700,
  sneakScore: 600,
  escapeBonus: 2000,
  featherBonus: 500,
};

export function stageAt(x) {
  for (let i = 0; i < STAGES.length; i++) {
    if (x < STAGES[i].x1 || i === STAGES.length - 1) return i;
  }
  return STAGES.length - 1;
}

// Ground height: the dining hall is run across the long table (y 1.6), the rest at 0.
// The table ends at x 1580; past the back door (x 1600) the woods floor is 0 again.
export function groundY(x) {
  return x >= 1200 && x < 1600 ? 1.6 : 0;
}

export function stageName(x) {
  return STAGES[stageAt(x)].name;
}
