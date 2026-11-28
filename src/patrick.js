// ============================================================================
//  PATRICK'S NUMBERS
//  This file is yours, Patrick. The game reads these numbers every time it starts.
//  Change a number, save the file, and the game changes. That is coding!
// ============================================================================

// MOON KAIJU: the kaiju that the Moon corrupted.
// 1 means "the same as a normal kaiju". 2 means "twice as much". 0.5 means "half".
// Patrick picked 6, 4, 8, 3 first, played it, said "too strong", and balanced it to 2, 2, 2, 2 (2026-11-28).
export const MOON_KAIJU = {
  health: 2,        // how much damage it can take before it falls
  damage: 2,        // how hard it hits
  speed: 2,         // how fast it walks
  size: 2,          // how big it is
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

// PLANET TITANS: the giants that come when a rocky planet gets nuked.
// 1 means "the same as the biggest normal kaiju". All 1 right now. You decide!
export const PLANET_TITAN = {
  health: 3,   // how much damage it can take
  damage: 1,   // how hard it hits
  speed: 1,    // how fast it walks
  size: 3,     // how big it is
  // Patrick picked 10, 5, 1, 3 first, played it, said "too strong", and balanced it to 3, 1, 1, 3 (2026-11-28).
};

// THE HUNGRY PLANETS
export const HUNGRY = {
  moonsPerGiant: 5,       // how many moons hit the Earth after each gas giant is crushed (1 to 12)
  handColor: '#2f8f5a',   // the colour of the giant hand
};

// THE GALAXY WAKES UP, and THE BLACK HOLE. Plain starter values. Make them yours!
export const GALAXY = {
  stars: 30,                   // how many stars open an eye in the sky (5 to 60)
  starColor: '#ffe14a',        // the colour of the living stars (Patrick picked yellow)
  starKaiju: 4,                // how many Star Kaiju you have to beat (1 to 8)
  blackHoleColor: '#ffe14a',   // the colour of the glowing ring around the black hole (Patrick picked yellow)
  pandoraColor: '#1f8a7a',     // the colour of the air on Pandora
};
