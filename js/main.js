(function () {
  "use strict";

  const WB = window.WB;
  const { Util, Storage } = WB;

  const dom = {
    screenMenu: document.getElementById("screen-menu"),
    screenGame: document.getElementById("screen-game"),
    start: document.getElementById("btn-start"),
    achievements: document.getElementById("btn-achievements"),
    howto: document.getElementById("btn-howto"),
    brand: document.getElementById("brand-button"),
    sfx: document.getElementById("btn-sfx"),
    music: document.getElementById("btn-music"),
    fullscreen: document.getElementById("btn-fullscreen"),
    pause: document.getElementById("btn-pause"),
    quit: document.getElementById("btn-quit"),
    canvas: document.getElementById("game-canvas"),
    hudScore: document.getElementById("hud-score"),
    hudLives: document.getElementById("hud-lives"),
    hudLevel: document.getElementById("hud-level"),
    hudLevelName: document.getElementById("hud-level-name"),
    hudCombo: document.getElementById("hud-combo"),
    ribbonLevel: document.getElementById("ribbon-level"),
    ribbonStatus: document.getElementById("ribbon-status"),
    bossPanel: document.getElementById("boss-panel"),
    bossFill: document.getElementById("boss-fill"),
    bossName: document.getElementById("boss-name"),
    bossHpText: document.getElementById("boss-hp-text"),
    effectTray: document.getElementById("effect-tray"),
    overlay: document.getElementById("game-overlay"),
    overlayCard: document.getElementById("overlay-card"),
    menuHighscore: document.getElementById("menu-highscore"),
    menuAchievements: document.getElementById("menu-achievements"),
    achievementModal: document.getElementById("modal-achievements"),
    howtoModal: document.getElementById("modal-howto"),
    achievementList: document.getElementById("achievement-list"),
    achievementCount: document.getElementById("achievement-count"),
    achievementFill: document.getElementById("achievement-fill"),
    toastStack: document.getElementById("toast-stack")
  };

  let currentScreen = "menu";
  let currentOverlay = null;
  let audioUnlocked = false;

  const settings = Storage.getSettings();
  const audio = WB.audio;
  audio.setSfxEnabled(settings.sfx);
  audio.setMusicEnabled(settings.music);
  audio.setScene("menu");

  const achievements = new WB.AchievementSystem((definition) => {
    audio.achievement();
    showToast(definition);
    updateMenuStats();
    renderAchievements();
  });

  const game = new WB.Game(dom.canvas, {
    onHud: updateHud,
    onLevelStart: () => {
      hideOverlay();
      audio.setPaused(false);
    },
    onLevelClear: showLevelClear,
    onGameOver: showGameOver,
    onVictory: showVictory,
    onPause: (paused) => {
      if (paused) showPauseOverlay();
      else if (currentOverlay === "pause") hideOverlay();
    }
  }, { audio, achievements });

  function unlockAudio() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    audio.unlock();
    if (currentScreen === "menu") audio.setScene("menu");
  }

  document.addEventListener("pointerdown", unlockAudio, true);
  document.addEventListener("keydown", unlockAudio, true);

  document.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (button && !button.disabled) audio.uiClick();
  }, true);

  function applySettingsToButtons() {
    dom.sfx.setAttribute("aria-pressed", String(settings.sfx));
    dom.music.setAttribute("aria-pressed", String(settings.music));
    dom.sfx.title = settings.sfx ? "Mute sound effects" : "Enable sound effects";
    dom.music.title = settings.music ? "Mute music" : "Enable music";
  }

  applySettingsToButtons();

  function setScreen(name) {
    currentScreen = name;
    dom.screenMenu.classList.toggle("is-active", name === "menu");
    dom.screenGame.classList.toggle("is-active", name === "game");
    dom.screenMenu.setAttribute("aria-hidden", String(name !== "menu"));
    dom.screenGame.setAttribute("aria-hidden", String(name !== "game"));
  }

  function showMenu() {
    hideOverlay();
    game.stop();
    audio.setPaused(false);
    audio.setScene("menu");
    setScreen("menu");
    updateMenuStats();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function startRun() {
    unlockAudio();
    hideOverlay();
    setScreen("game");
    audio.setPaused(false);
    audio.setScene("game");
    game.startRun();
  }

  function updateMenuStats() {
    const stats = Storage.stats();
    dom.menuHighscore.textContent = Util.formatScore(stats.highScore);
    dom.menuAchievements.textContent = `${achievements.getCount()} / ${achievements.getTotal()}`;
  }

  function updateHud(hud) {
    dom.hudScore.textContent = Util.formatScore(hud.score);
    dom.hudLevel.textContent = `${String(hud.levelNumber).padStart(2, "0")} / ${String(hud.totalLevels).padStart(2, "0")}`;
    dom.hudLevelName.textContent = hud.levelName;
    dom.hudCombo.textContent = `x${hud.multiplier}`;
    dom.hudCombo.classList.toggle("combo-hot", hud.multiplier >= 3);
    dom.hudCombo.title = `${hud.combo} hit chain`;
    dom.ribbonLevel.textContent = `SECTOR ${String(hud.levelNumber).padStart(2, "0")}`;
    dom.ribbonStatus.textContent = hud.status;

    renderLives(hud.lives);
    renderEffects(hud.effects);
    updateBossPanel(hud);
  }

  function renderLives(lives) {
    const slots = Math.max(3, Math.min(6, lives));
    let html = "";
    for (let i = 0; i < slots; i += 1) {
      html += `<span class="life-core${i < lives ? "" : " lost"}"></span>`;
    }
    dom.hudLives.innerHTML = html;
    dom.hudLives.setAttribute("aria-label", `${lives} lives remaining`);
  }

  function renderEffects(effects) {
    if (!effects || !effects.length) {
      dom.effectTray.innerHTML = "";
      return;
    }

    dom.effectTray.innerHTML = effects.map((effect) => {
      const timer = effect.remaining > 0 ? ` ${Math.ceil(effect.remaining)}s` : "";
      return `<span class="effect-pill" data-type="${effect.type}">${effect.label}${timer}</span>`;
    }).join("");
  }

  function updateBossPanel(hud) {
    const boss = hud.boss;
    if (!boss || hud.state === "gameover" || hud.state === "victory") {
      dom.bossPanel.hidden = true;
      return;
    }

    dom.bossPanel.hidden = false;
    const percent = Math.max(0, Math.round(boss.ratio * 100));
    dom.bossFill.style.width = `${percent}%`;
    dom.bossHpText.textContent = `${percent}%`;
    dom.bossName.textContent = `${boss.name} // PHASE 0${boss.phase}`;
  }

  function hideOverlay() {
    dom.overlay.hidden = true;
    dom.overlayCard.innerHTML = "";
    dom.overlayCard.className = "overlay-card";
    currentOverlay = null;
  }

  function showOverlay(kind, html) {
    currentOverlay = kind;
    dom.overlayCard.className = `overlay-card overlay-${kind}`;
    dom.overlayCard.innerHTML = html;
    dom.overlay.hidden = false;
    window.requestAnimationFrame(() => {
      const focusTarget = dom.overlayCard.querySelector("[data-autofocus]") || dom.overlayCard.querySelector("button");
      if (focusTarget) focusTarget.focus({ preventScroll: true });
    });
  }

  function overlayStats(entries) {
    return `<div class="overlay-stats">${entries.map(([label, value]) => (
      `<div class="overlay-stat"><span>${label}</span><strong>${value}</strong></div>`
    )).join("")}</div>`;
  }

  function showPauseOverlay() {
    if (currentScreen !== "game") return;
    showOverlay("pause", `
      <span class="overlay-kicker"><span class="status-dot"></span> PROCESS SUSPENDED</span>
      <h2>SYSTEM PAUSED</h2>
      <p>The connection is being held open. Resume when you are ready to keep breaking the web.</p>
      ${overlayStats([
        ["SCORE", Util.formatScore(game.score)],
        ["SECTOR", String(game.levelIndex + 1).padStart(2, "0")],
        ["LIVES", String(Math.max(0, game.lives))],
        ["COMBO", `x${game.multiplier}`]
      ])}
      <div class="overlay-actions">
        <button class="btn btn-primary" type="button" data-action="resume" data-autofocus>RESUME RUN</button>
        <button class="btn" type="button" data-action="restart">RESTART RUN</button>
        <button class="btn" type="button" data-action="menu">QUIT TO MENU</button>
      </div>
    `);
  }

  function showLevelClear(data) {
    const nextLabel = data.nextLevelName ? `NEXT: ${data.nextLevelName}` : "FINAL NODE";
    showOverlay("success", `
      <span class="overlay-kicker"><span class="status-dot"></span> SECTOR PURGED</span>
      <h2>SECTOR ${String(data.levelNumber).padStart(2, "0")} CLEARED</h2>
      <p>${data.levelName} has been dismantled. ${nextLabel} is waiting on the other side of the firewall.</p>
      ${overlayStats([
        ["TOTAL SCORE", Util.formatScore(data.score)],
        ["RUN TIME", Util.formatTime(data.time)],
        ["BEST COMBO", `${data.bestCombo} HITS`],
        ["COMPONENTS", String(data.bricksDestroyed)]
      ])}
      <div class="overlay-actions">
        <button class="btn btn-primary" type="button" data-action="next" data-autofocus>NEXT SECTOR</button>
        <button class="btn" type="button" data-action="menu">MAIN MENU</button>
      </div>
    `);
  }

  function recordRun(data) {
    const result = Storage.recordRun(data);
    updateMenuStats();
    return result;
  }

  function showRecordBadge(isHighScore, score) {
    if (!isHighScore || score <= 0) return "";
    return `<div class="overlay-record"><span class="status-dot"></span> NEW HIGH SCORE // ${Util.formatScore(score)}</div>`;
  }

  function showGameOver(data) {
    audio.setPaused(true);
    const result = recordRun(data);
    dom.bossPanel.hidden = true;
    showOverlay("danger", `
      <span class="overlay-kicker"><span class="status-dot danger"></span> CONNECTION TERMINATED</span>
      <h2>GAME OVER</h2>
      <p>The site defended itself. Your data core is gone, but the apocalypse can always be rebooted.</p>
      ${showRecordBadge(result.isHighScore, data.score)}
      ${overlayStats([
        ["FINAL SCORE", Util.formatScore(data.score)],
        ["SECTOR", `${String(data.level).padStart(2, "0")} / 05`],
        ["BEST COMBO", `${data.bestCombo} HITS`],
        ["HIGH SCORE", Util.formatScore(result.highScore)]
      ])}
      <div class="overlay-actions">
        <button class="btn btn-primary" type="button" data-action="restart" data-autofocus>RUN AGAIN</button>
        <button class="btn" type="button" data-action="menu">MAIN MENU</button>
      </div>
    `);
  }

  function showVictory(data) {
    audio.setPaused(true);
    const result = recordRun(data);
    dom.bossPanel.hidden = true;
    showOverlay("success", `
      <span class="overlay-kicker"><span class="status-dot"></span> CAMPAIGN COMPLETE</span>
      <h2>DIGITAL APOCALYPSE</h2>
      <p>OMNICORP is offline. The fake websites are dust, the mainframe is dark, and the web belongs to the breakers.</p>
      ${showRecordBadge(result.isHighScore, data.score)}
      ${overlayStats([
        ["FINAL SCORE", Util.formatScore(data.score)],
        ["RUN TIME", Util.formatTime(data.time)],
        ["BEST COMBO", `${data.bestCombo} HITS`],
        ["POWER-UPS", String(data.powerupsCollected)]
      ])}
      <div class="overlay-actions">
        <button class="btn btn-primary" type="button" data-action="restart" data-autofocus>NEW RUN</button>
        <button class="btn" type="button" data-action="menu">MAIN MENU</button>
      </div>
    `);
  }

  dom.overlayCard.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const action = button.getAttribute("data-action");

    if (action === "resume") {
      hideOverlay();
      game.resume();
    } else if (action === "next") {
      hideOverlay();
      game.nextLevel();
    } else if (action === "restart") {
      startRun();
    } else if (action === "menu") {
      showMenu();
    }
  });

  dom.start.addEventListener("click", startRun);
  dom.achievements.addEventListener("click", () => {
    renderAchievements();
    openModal(dom.achievementModal);
  });
  dom.howto.addEventListener("click", () => openModal(dom.howtoModal));

  dom.pause.addEventListener("click", () => {
    if (game.state === "paused") {
      hideOverlay();
      game.resume();
    } else if (game.state === "playing" || game.state === "ready") {
      game.pause();
    }
  });

  dom.quit.addEventListener("click", () => {
    if (game.state === "playing" || game.state === "ready") {
      game.pause();
    } else if (game.state === "paused") {
      showPauseOverlay();
    } else {
      showMenu();
    }
  });

  dom.brand.addEventListener("click", () => {
    if (currentScreen === "game" && (game.state === "playing" || game.state === "ready")) {
      game.pause();
    } else {
      showMenu();
    }
  });

  dom.sfx.addEventListener("click", () => {
    settings.sfx = !settings.sfx;
    audio.setSfxEnabled(settings.sfx);
    Storage.saveSettings(settings);
    applySettingsToButtons();
  });

  dom.music.addEventListener("click", () => {
    settings.music = !settings.music;
    audio.setMusicEnabled(settings.music);
    Storage.saveSettings(settings);
    applySettingsToButtons();
    if (settings.music && currentScreen === "menu") audio.setScene("menu");
  });

  dom.fullscreen.addEventListener("click", () => {
    if (!document.fullscreenElement) {
      const request = document.documentElement.requestFullscreen;
      if (request) request.call(document.documentElement).catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  });

  function renderAchievements() {
    const list = achievements.getList();
    const count = achievements.getCount();
    const total = achievements.getTotal();
    const percent = total > 0 ? (count / total) * 100 : 0;

    dom.achievementCount.textContent = `${count} / ${total} UNLOCKED`;
    dom.achievementFill.style.width = `${percent}%`;
    dom.achievementList.innerHTML = list.map((achievement) => `
      <article class="achievement-item ${achievement.unlocked ? "unlocked" : "locked"}">
        <div class="achievement-icon">${achievement.icon}</div>
        <div class="achievement-copy">
          <strong>${achievement.name}</strong>
          <span>${achievement.description}</span>
        </div>
      </article>
    `).join("");
  }

  function showToast(definition) {
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.innerHTML = `
      <div class="toast-mark">${definition.icon}</div>
      <div class="toast-copy">
        <span>ACHIEVEMENT UNLOCKED</span>
        <strong>${definition.name}</strong>
        <small>${definition.description}</small>
      </div>
    `;
    dom.toastStack.appendChild(toast);

    window.setTimeout(() => {
      toast.classList.add("is-leaving");
      window.setTimeout(() => toast.remove(), 260);
    }, 4100);
  }

  function openModal(modal) {
    closeModals();
    modal.hidden = false;
    const firstFocus = modal.querySelector(".modal-close") || modal.querySelector("button");
    window.setTimeout(() => {
      if (firstFocus) firstFocus.focus({ preventScroll: true });
    }, 20);
  }

  function closeModals() {
    dom.achievementModal.hidden = true;
    dom.howtoModal.hidden = true;
  }

  document.querySelectorAll("[data-close-modal]").forEach((button) => {
    button.addEventListener("click", closeModals);
  });

  [dom.achievementModal, dom.howtoModal].forEach((modal) => {
    modal.addEventListener("click", (event) => {
      if (event.target === modal) closeModals();
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (!dom.achievementModal.hidden || !dom.howtoModal.hidden) {
        closeModals();
        return;
      }
    }

    if (currentScreen === "menu" && event.key === "Enter" && dom.achievementModal.hidden && dom.howtoModal.hidden) {
      const tag = document.activeElement ? document.activeElement.tagName : "";
      if (tag !== "BUTTON" && tag !== "INPUT" && tag !== "TEXTAREA") {
        event.preventDefault();
        startRun();
      }
    }
  });

  document.addEventListener("fullscreenchange", () => {
    dom.fullscreen.setAttribute("aria-label", document.fullscreenElement ? "Exit fullscreen" : "Enter fullscreen");
  });

  renderAchievements();
  updateMenuStats();
  setScreen("menu");

  window.WB_DEBUG = {
    game,
    achievements,
    storage: Storage
  };
})();
