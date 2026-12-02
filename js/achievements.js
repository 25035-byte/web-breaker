(function () {
  "use strict";

  const WB = (window.WB = window.WB || {});

  const DEFINITIONS = [
    {
      id: "first_blood",
      name: "HELLO, WORLD",
      description: "Destroy your first web component.",
      icon: "</>"
    },
    {
      id: "combo_3",
      name: "RACE CONDITION",
      description: "Reach a x3 score multiplier.",
      icon: "x3"
    },
    {
      id: "sector_1",
      name: "LANDING PARTY",
      description: "Clear Sector 01.",
      icon: "01"
    },
    {
      id: "sector_3",
      name: "DEEP DIVE",
      description: "Clear Sector 03.",
      icon: "03"
    },
    {
      id: "power_5",
      name: "PAYLOAD DELIVERED",
      description: "Collect 5 power-ups in a single run.",
      icon: "+5"
    },
    {
      id: "multiball_3",
      name: "THREAD SPAWNER",
      description: "Have 3 data cores active at once.",
      icon: "***"
    },
    {
      id: "laser_10",
      name: "PHOTON PURGE",
      description: "Destroy 10 components with lasers in one run.",
      icon: "LZ"
    },
    {
      id: "explosive",
      name: "ZERO-DAY",
      description: "Detonate an explosive component.",
      icon: "X"
    },
    {
      id: "flawless",
      name: "NO DOWNTIME",
      description: "Clear a sector without losing a life.",
      icon: "HP"
    },
    {
      id: "score_10k",
      name: "HIGH ROLLER",
      description: "Score 10,000 points in a single run.",
      icon: "10K"
    },
    {
      id: "boss_down",
      name: "404: BOSS NOT FOUND",
      description: "Shut down the OMNICORP mainframe.",
      icon: "B0S"
    },
    {
      id: "campaign",
      name: "FULL STACK",
      description: "Complete the digital apocalypse campaign.",
      icon: "OK"
    }
  ];

  class AchievementSystem {
    constructor(onUnlock) {
      this.onUnlock = typeof onUnlock === "function" ? onUnlock : null;
      this.unlocked = WB.Storage.getAchievements();
      this.run = this.freshRun();
    }

    freshRun() {
      return {
        powerups: 0,
        laserBricks: 0,
        bricks: 0
      };
    }

    startRun() {
      this.run = this.freshRun();
    }

    getTotal() {
      return DEFINITIONS.length;
    }

    getCount() {
      return DEFINITIONS.filter((achievement) => this.unlocked[achievement.id]).length;
    }

    getList() {
      return DEFINITIONS.map((achievement) => ({
        ...achievement,
        unlocked: Boolean(this.unlocked[achievement.id]),
        unlockedAt: this.unlocked[achievement.id] ? this.unlocked[achievement.id].unlockedAt : null
      }));
    }

    unlock(id) {
      const definition = DEFINITIONS.find((achievement) => achievement.id === id);
      if (!definition || this.unlocked[id]) return false;
      if (!WB.Storage.unlockAchievement(id)) return false;

      this.unlocked[id] = {
        unlockedAt: new Date().toISOString()
      };

      if (this.onUnlock) this.onUnlock(definition);
      return true;
    }

    handleEvent(type, payload) {
      const data = payload || {};

      switch (type) {
        case "brickDestroyed":
          this.run.bricks += 1;
          this.unlock("first_blood");
          if (data.type === "X") this.unlock("explosive");
          if (data.byLaser) {
            this.run.laserBricks += 1;
            if (this.run.laserBricks >= 10) this.unlock("laser_10");
          }
          break;

        case "combo":
          if ((data.multiplier || 1) >= 3) this.unlock("combo_3");
          break;

        case "powerupCollected":
          this.run.powerups += 1;
          if (this.run.powerups >= 5) this.unlock("power_5");
          break;

        case "multiball":
          if ((data.count || 0) >= 3) this.unlock("multiball_3");
          break;

        case "levelClear":
          if (data.levelId === 1) this.unlock("sector_1");
          if (data.levelId === 3) this.unlock("sector_3");
          if (data.livesLost === 0) this.unlock("flawless");
          break;

        case "score":
          if ((data.score || 0) >= 10000) this.unlock("score_10k");
          break;

        case "bossDefeated":
          this.unlock("boss_down");
          break;

        case "victory":
          this.unlock("campaign");
          break;

        default:
          break;
      }
    }
  }

  WB.ACHIEVEMENT_DEFINITIONS = DEFINITIONS;
  WB.AchievementSystem = AchievementSystem;
})();
