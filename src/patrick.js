// ============================================================================
//  PATRICK'S NUMBERS
//  This file is yours, Patrick. The game reads these numbers every time it starts.
//  Change a number, save the file, and the game changes. That is coding!
// ============================================================================

// MOON KAIJU: the kaiju that the Moon corrupted.
// 1 means "the same as a normal kaiju". 2 means "twice as much". 0.5 means "half".
// Patrick picked 6, 4, 8, 3 on 2026-11-28.
export const MOON_KAIJU = {
  health: 6,        // how much damage it can take before it falls
  damage: 4,        // how hard it hits
  speed: 8,         // how fast it walks
  size: 3,          // how big it is
  glow: '#ffb04a',  // its glow colour. '#ffb04a' is orange. Try '#ff0000' (red) or '#00ff00' (green)
};

// THE MOON SHOT: the last mission of this part. The tripods charge up, then all shoot the Moon at once.
// These are plain starter values. Make them yours!
export const MOON_SHOT = {
  tripods: 4,             // how many tripods shoot the Moon (1 to 8)
  chargeSeconds: 60,      // how many seconds they need to charge up before they fire
  laserColor: '#ffffff',  // the colour of their lasers. '#ffffff' is white. '#ff0000' is red, '#00ff00' is green, '#00aaff' is blue
  moonPieces: 40,         // how many pieces the Moon breaks into (10 to 80)
  planetEyeColor: '#ffffff', // the colour of the planets' eyes when they wake up at the end
};
