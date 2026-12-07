// Planet facts and the simplified sizes used in the 3D scene.
// Real distances would make the outer planets invisible, so `distance`
// and `radius` are display sizes. The on-screen disclaimer says so.
//
// `orbitSeconds` is how long one lap around the Sun takes at 1× speed.
// `spinSeconds` is how long the planet takes to turn once. Both are
// slowed down so they are easy to watch.

const SOLAR_BODIES = [
  {
    id: "sun",
    name: "Sun",
    kind: "star",
    kindLabel: "Star",
    distanceLabel: "Center of the solar system",
    temperature: "5,500°C at the surface",
    diameter: "1.39 million km",
    gravity: "274 m/s²",
    year: "230 million years, around the galaxy",
    facts: [
      "The Sun holds about 99.8% of all the mass in the solar system.",
      "Its light comes from hydrogen atoms fusing into helium in the core."
    ],
    radius: 1.05,
    distance: 0,
    tilt: 7,
    orbitSeconds: 0,
    spinSeconds: 40,
    color: "#ffb02e"
  },
  {
    id: "mercury",
    name: "Mercury",
    kind: "planet",
    kindLabel: "Planet",
    distanceLabel: "57.9 million km",
    temperature: "167°C average",
    diameter: "4,879 km",
    gravity: "3.7 m/s²",
    year: "88 Earth days",
    facts: [
      "Mercury is the smallest planet in the solar system.",
      "One sunrise-to-sunrise day there lasts 176 Earth days, longer than its year."
    ],
    radius: 0.16,
    distance: 2.15,
    tilt: 0,
    orbitSeconds: 16,
    spinSeconds: 18,
    color: "#b9b3a8"
  },
  {
    id: "venus",
    name: "Venus",
    kind: "planet",
    kindLabel: "Planet",
    distanceLabel: "108.2 million km",
    temperature: "464°C average",
    diameter: "12,104 km",
    gravity: "8.9 m/s²",
    year: "225 Earth days",
    facts: [
      "Venus is the hottest planet because its thick clouds trap heat.",
      "It spins in the opposite direction from most of the other planets."
    ],
    radius: 0.24,
    distance: 3.15,
    tilt: 3,
    orbitSeconds: 24,
    spinSeconds: 26,
    color: "#e6c98a"
  },
  {
    id: "earth",
    name: "Earth",
    kind: "planet",
    kindLabel: "Planet",
    distanceLabel: "149.6 million km",
    temperature: "15°C average",
    diameter: "12,742 km",
    gravity: "9.8 m/s²",
    year: "365.25 Earth days",
    facts: [
      "Earth is the only planet known to have liquid water and life.",
      "About 71% of its surface is covered by oceans."
    ],
    radius: 0.26,
    distance: 4.15,
    tilt: 23,
    orbitSeconds: 32,
    spinSeconds: 14,
    color: "#2f6fbe"
  },
  {
    id: "mars",
    name: "Mars",
    kind: "planet",
    kindLabel: "Planet",
    distanceLabel: "227.9 million km",
    temperature: "−63°C average",
    diameter: "6,779 km",
    gravity: "3.7 m/s²",
    year: "687 Earth days",
    facts: [
      "Iron oxide dust makes Mars look red.",
      "Olympus Mons, its largest volcano, is the tallest in the solar system."
    ],
    radius: 0.18,
    distance: 5.15,
    tilt: 25,
    orbitSeconds: 42,
    spinSeconds: 15,
    color: "#c15b32"
  },
  {
    id: "jupiter",
    name: "Jupiter",
    kind: "planet",
    kindLabel: "Planet",
    distanceLabel: "778.5 million km",
    temperature: "−110°C at the cloud tops",
    diameter: "139,820 km",
    gravity: "24.8 m/s²",
    year: "12 Earth years",
    facts: [
      "The Great Red Spot is a storm bigger than Earth.",
      "Jupiter is the largest planet and has more than 90 moons."
    ],
    radius: 0.58,
    distance: 6.7,
    tilt: 3,
    orbitSeconds: 56,
    spinSeconds: 10,
    color: "#d2b48a"
  },
  {
    id: "saturn",
    name: "Saturn",
    kind: "planet",
    kindLabel: "Planet",
    distanceLabel: "1.43 billion km",
    temperature: "−140°C at the cloud tops",
    diameter: "116,460 km",
    gravity: "10.4 m/s²",
    year: "29 Earth years",
    facts: [
      "Saturn’s rings are made mostly of chunks of ice and rock.",
      "It is the least dense planet. It would float if there were a big enough ocean."
    ],
    radius: 0.48,
    distance: 8.45,
    tilt: 27,
    orbitSeconds: 70,
    spinSeconds: 11,
    color: "#e6d3a4",
    rings: true
  },
  {
    id: "uranus",
    name: "Uranus",
    kind: "planet",
    kindLabel: "Planet",
    distanceLabel: "2.87 billion km",
    temperature: "−195°C average",
    diameter: "50,724 km",
    gravity: "8.9 m/s²",
    year: "84 Earth years",
    facts: [
      "Uranus rotates on its side, likely after a huge collision long ago.",
      "Methane gas in its atmosphere gives it a blue-green color."
    ],
    radius: 0.34,
    distance: 10.05,
    tilt: 90,
    orbitSeconds: 84,
    spinSeconds: 16,
    color: "#7fd0d4"
  },
  {
    id: "neptune",
    name: "Neptune",
    kind: "planet",
    kindLabel: "Planet",
    distanceLabel: "4.50 billion km",
    temperature: "−200°C average",
    diameter: "49,244 km",
    gravity: "11.2 m/s²",
    year: "165 Earth years",
    facts: [
      "Neptune has the fastest winds in the solar system.",
      "Astronomers predicted Neptune with mathematics before anyone saw it."
    ],
    radius: 0.33,
    distance: 11.55,
    tilt: 28,
    orbitSeconds: 98,
    spinSeconds: 16,
    color: "#3d5fdd"
  }
];

// These are not one of the eight planets. The scene attaches them itself:
// the Moon circles Earth, the comet follows a stretched path, and the
// belt is a ring of rocks between Mars and Jupiter.
const EXTRA_BODIES = [
  {
    id: "moon",
    name: "Moon",
    kind: "moon",
    kindLabel: "Moon",
    distanceTitle: "Distance",
    distanceLabel: "384,400 km from Earth",
    temperature: "127°C in sunlight, −173°C at night",
    diameter: "3,475 km",
    gravity: "1.6 m/s²",
    year: "27.3 Earth days around Earth",
    facts: [
      "The Moon is Earth’s only natural satellite.",
      "The same side of the Moon always faces Earth."
    ],
    radius: 0.07,
    distance: 0.72,
    hitRadius: 0.1,
    labelWidth: "0.7",
    tilt: 7,
    orbitSeconds: 10,
    spinSeconds: 20,
    texture: "moon"
  },
  {
    id: "comet",
    name: "Comet",
    kind: "comet",
    kindLabel: "Comet",
    distanceTitle: "Distance",
    distanceLabel: "Changes along a stretched orbit",
    temperature: "Frozen, until it nears the Sun",
    diameter: "A few kilometers, plus a long tail",
    gravity: "Too weak to stand on",
    year: "Years to centuries, depending on the comet",
    facts: [
      "A comet is ice and dust. Its tail always points away from the Sun.",
      "Halley’s Comet comes back about every 76 years."
    ],
    radius: 0.055,
    distance: 0,
    hitRadius: 0.18,
    labelWidth: "0.85",
    tilt: 0,
    orbitSeconds: 46,
    spinSeconds: 12,
    texture: "color",
    color: "#f7fbff",
    path: "ellipse",
    ellipseA: 12.2,
    ellipseB: 3.4,
    tail: true
  },
  {
    id: "asteroid-belt",
    name: "Asteroid Belt",
    kind: "belt",
    kindLabel: "Asteroids",
    distanceTitle: "Distance",
    distanceLabel: "Between Mars and Jupiter",
    temperature: "About −73°C",
    diameter: "Most are smaller than a city",
    gravity: "Very weak",
    year: "3 to 6 Earth years",
    facts: [
      "The belt is leftover rock that never gathered into a planet.",
      "Ceres, the largest object in the belt, is a dwarf planet."
    ],
    radius: 0.04,
    distance: 3.05,
    tilt: 0,
    orbitSeconds: 70,
    spinSeconds: 40,
    texture: "color",
    color: "#8d7b68",
    path: "belt"
  }
];

function getBody(id) {
  const lists = [SOLAR_BODIES, EXTRA_BODIES];
  for (let i = 0; i < lists.length; i += 1) {
    const found = lists[i].find(function (body) {
      return body.id === id;
    });
    if (found) {
      return found;
    }
  }
  return null;
}
