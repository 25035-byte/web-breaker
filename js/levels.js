(function () {
  "use strict";

  const WB = (window.WB = window.WB || {});

  const BRICK_TYPES = {
    D: {
      key: "div",
      name: "DIV",
      label: "DIV",
      hp: 1,
      score: 50,
      color: "#27e7ff",
      dropChance: 0.15
    },
    N: {
      key: "nav",
      name: "NAV",
      label: "NAV",
      hp: 1,
      score: 65,
      color: "#3b8cff",
      dropChance: 0.16
    },
    C: {
      key: "card",
      name: "CARD",
      label: "CARD",
      hp: 2,
      score: 120,
      color: "#9d5cff",
      dropChance: 0.22
    },
    S: {
      key: "script",
      name: "SCRIPT",
      label: "JS",
      hp: 2,
      score: 135,
      color: "#ff3d9f",
      dropChance: 0.22
    },
    B: {
      key: "db",
      name: "DATABASE",
      label: "SQL",
      hp: 3,
      score: 190,
      color: "#c65bff",
      dropChance: 0.28
    },
    F: {
      key: "firewall",
      name: "FIREWALL",
      label: "FW",
      hp: 3,
      score: 220,
      color: "#ff9f43",
      dropChance: 0.3
    },
    P: {
      key: "power",
      name: "POWER NODE",
      label: "PWR",
      hp: 1,
      score: 80,
      color: "#48f5a4",
      dropChance: 1,
      power: true
    },
    X: {
      key: "explosive",
      name: "EXPLOIT",
      label: "XPL",
      hp: 1,
      score: 150,
      color: "#ffe45e",
      dropChance: 0.16,
      explosive: true,
      blastRadius: 126
    },
    U: {
      key: "encrypted",
      name: "ENCRYPTED",
      label: "LOCK",
      hp: Infinity,
      score: 0,
      color: "#526b92",
      dropChance: 0,
      unbreakable: true
    }
  };

  const LEVELS = [
    {
      id: 1,
      name: "LANDING PAGE",
      subtitle: "PUBLIC INTERFACE",
      description: "The front door of the machine. Strip it down to the frame.",
      rows: [
        "DDDDDDDDDDDD",
        "DDDDDDDDDDDD",
        "..NNNNNNNN..",
        "..CCCCCCCC..",
        "..SSSSSSSS..",
        "...P....P..."
      ],
      baseSpeed: 326,
      palette: ["#27e7ff", "#3b8cff"]
    },
    {
      id: 2,
      name: "SEARCH RESULTS",
      subtitle: "INDEXED CHAOS",
      description: "Ten thousand cached pages. None of them are real.",
      rows: [
        "NNNN....NNNN",
        "DDDD....DDDD",
        "..CCCCCCCC..",
        "..SSSSSSSS..",
        ".BBB.PP.BBB.",
        "...F....F..."
      ],
      baseSpeed: 344,
      palette: ["#3b8cff", "#9d5cff"]
    },
    {
      id: 3,
      name: "CLOUD DATABASE",
      subtitle: "ROOT ACCESS",
      description: "Every record has a lock. Break the locks, break the cloud.",
      rows: [
        ".BBBBBBBBBB.",
        ".BSSBBBBSSB.",
        "CCCCCCCCCCCC",
        "..SSSSSSSS..",
        "..P..XX..P..",
        "NNNN....NNNN",
        ".F..F..F..F."
      ],
      baseSpeed: 362,
      palette: ["#c65bff", "#ff3d9f"]
    },
    {
      id: 4,
      name: "FIREWALL",
      subtitle: "SECURITY LAYER",
      description: "Encrypted nodes are unbreakable. Find the gaps in the perimeter.",
      rows: [
        ".U.FFFFFF.U.",
        "FFFFF..FFFFF",
        ".BB..XX..BB.",
        "..SSSSSSSS..",
        "...P....P...",
        "UU........UU",
        "..CCCCCCCC.."
      ],
      baseSpeed: 380,
      palette: ["#ff9f43", "#ff3d9f"]
    },
    {
      id: 5,
      name: "OMNICORP MAINFRAME",
      subtitle: "FINAL NODE",
      description: "The site is alive. Delete it from the inside.",
      rows: [],
      baseSpeed: 398,
      palette: ["#ff456b", "#ffe45e"],
      boss: {
        name: "OMNICORP // MAINFRAME",
        hp: 130,
        speed: 84,
        ballDamage: 7,
        laserDamage: 1
      }
    }
  ];

  LEVELS.forEach((level) => {
    level.rows.forEach((row) => {
      if (row.length !== 12) {
        console.warn(`Level ${level.id} has an invalid row width: ${row.length}`);
      }
    });
  });

  WB.BRICK_TYPES = BRICK_TYPES;
  WB.LEVELS = LEVELS;
})();
