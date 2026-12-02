(function () {
  "use strict";

  const WB = (window.WB = window.WB || {});
  const PREFIX = "webbreaker.v1.";

  const memoryStore = new Map();

  function readRaw(key) {
    try {
      const value = window.localStorage.getItem(PREFIX + key);
      return value === null ? memoryStore.get(key) ?? null : value;
    } catch (error) {
      return memoryStore.get(key) ?? null;
    }
  }

  function writeRaw(key, value) {
    memoryStore.set(key, value);
    try {
      window.localStorage.setItem(PREFIX + key, value);
    } catch (error) {
      return false;
    }
    return true;
  }

  function readJson(key, fallback) {
    const raw = readRaw(key);
    if (raw === null) return fallback;
    try {
      const parsed = JSON.parse(raw);
      return parsed === null || parsed === undefined ? fallback : parsed;
    } catch (error) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    return writeRaw(key, JSON.stringify(value));
  }

  const Storage = {
    highScore() {
      const value = readJson("stats", {});
      return Math.max(0, Number(value.highScore) || 0);
    },

    stats() {
      const value = readJson("stats", {});
      return {
        highScore: Math.max(0, Number(value.highScore) || 0),
        bestCombo: Math.max(0, Number(value.bestCombo) || 0),
        totalRuns: Math.max(0, Number(value.totalRuns) || 0),
        totalBricks: Math.max(0, Number(value.totalBricks) || 0),
        victories: Math.max(0, Number(value.victories) || 0),
        runs: Array.isArray(value.runs) ? value.runs.slice(0, 5) : []
      };
    },

    recordRun(data) {
      const stats = this.stats();
      const score = Math.max(0, Math.floor(Number(data.score) || 0));
      const previousHigh = stats.highScore;
      const isHighScore = score > previousHigh;

      stats.highScore = Math.max(previousHigh, score);
      stats.bestCombo = Math.max(stats.bestCombo, Number(data.bestCombo) || 0);
      stats.totalRuns += 1;
      stats.totalBricks += Math.max(0, Number(data.bricksDestroyed) || 0);
      if (data.victory) stats.victories += 1;

      stats.runs.push({
        score,
        level: Math.max(1, Number(data.level) || 1),
        victory: Boolean(data.victory),
        combo: Math.max(0, Number(data.bestCombo) || 0),
        date: new Date().toISOString()
      });

      stats.runs.sort((a, b) => b.score - a.score);
      stats.runs = stats.runs.slice(0, 5);
      writeJson("stats", stats);

      return {
        isHighScore,
        previousHigh,
        highScore: stats.highScore,
        stats
      };
    },

    getSettings() {
      const settings = readJson("settings", {});
      return {
        music: settings.music !== false,
        sfx: settings.sfx !== false
      };
    },

    saveSettings(settings) {
      return writeJson("settings", {
        music: settings.music !== false,
        sfx: settings.sfx !== false
      });
    },

    getAchievements() {
      const unlocked = readJson("achievements", {});
      if (!unlocked || typeof unlocked !== "object" || Array.isArray(unlocked)) return {};
      return unlocked;
    },

    unlockAchievement(id) {
      const unlocked = this.getAchievements();
      if (unlocked[id]) return false;
      unlocked[id] = {
        unlockedAt: new Date().toISOString()
      };
      writeJson("achievements", unlocked);
      return true;
    },

    clearAll() {
      ["stats", "settings", "achievements"].forEach((key) => {
        try {
          window.localStorage.removeItem(PREFIX + key);
        } catch (error) {
          void error;
        }
        memoryStore.delete(key);
      });
    }
  };

  WB.Storage = Storage;
})();
