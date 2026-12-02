(function () {
  "use strict";

  const WB = (window.WB = window.WB || {});
  const { Util, ARENA, POWERUPS } = WB;

  const STARTING_LIVES = 3;
  const MAX_LIVES = 6;
  const COMBO_WINDOW = 4;
  const GRID_COLS = 12;
  const BRICK_GAP = 6;
  const BRICK_HEIGHT = 28;
  const BRICK_TOP = 88;
  const BRICK_LEFT = 48;
  const BRICK_RIGHT = ARENA.width - 48;
  const BRICK_ROW_GAP = 7;

  const CODE_RAIN = ["01", "{}", "</>", "404", "#", "=>", "[]", "&&", "null", "0x"];

  class Game {
    constructor(canvas, callbacks, dependencies) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: false });
      this.callbacks = callbacks || {};
      this.audio = dependencies && dependencies.audio ? dependencies.audio : null;
      this.achievements = dependencies && dependencies.achievements ? dependencies.achievements : null;

      this.width = ARENA.width;
      this.height = ARENA.height;
      this.dpr = 1;

      this.input = {
        left: false,
        right: false,
        pointerActive: false,
        pointerX: null
      };

      this.paddle = new WB.Paddle(this);
      this.particles = new WB.ParticleSystem();
      this.balls = [];
      this.bricks = [];
      this.powerups = [];
      this.lasers = [];
      this.boss = null;

      this.state = "idle";
      this.pausedFrom = "playing";
      this.levelIndex = 0;
      this.level = null;
      this.score = 0;
      this.lives = STARTING_LIVES;
      this.combo = 0;
      this.comboTimer = 0;
      this.multiplier = 1;
      this.bestCombo = 0;
      this.bricksDestroyed = 0;
      this.powerupsCollected = 0;
      this.livesLostThisLevel = 0;
      this.runTime = 0;
      this.time = 0;

      this.effects = {
        expand: 0,
        slow: 0,
        laser: 0
      };

      this.shotCooldown = 0;
      this.wallSoundCooldown = 0;
      this.hudTimer = 0;
      this.clearDelay = -1;
      this.transitionTimer = 0;
      this.introTimer = 0;
      this.bossWarning = 0;
      this.shake = 0;
      this.flashAmount = 0;
      this.flashColor = "255, 69, 107";
      this.notice = null;
      this.deathParticleTimer = 0;
      this.runFinished = false;

      this.stars = [];
      this.codeRain = [];
      this.createBackgroundSeed();

      this.lastTimestamp = 0;
      this.raf = 0;
      this.running = false;
      this.lastDpr = 0;

      this.resizeCanvas();
      this.bindEvents();
      this.startLoop();
    }

    call(name, ...args) {
      const fn = this.callbacks[name];
      if (typeof fn === "function") fn(...args);
    }

    createBackgroundSeed() {
      for (let i = 0; i < 58; i += 1) {
        this.stars.push({
          x: Util.rand(ARENA.left, ARENA.right),
          y: Util.rand(ARENA.top, this.height),
          size: Util.rand(0.7, 1.9),
          speed: Util.rand(3, 14),
          alpha: Util.rand(0.08, 0.35),
          drift: Util.rand(-2, 2)
        });
      }

      for (let i = 0; i < 14; i += 1) {
        this.codeRain.push({
          x: ARENA.left + 30 + i * 64 + Util.rand(-14, 14),
          y: Util.rand(0, this.height),
          speed: Util.rand(14, 34),
          glyph: Util.pick(CODE_RAIN),
          alpha: Util.rand(0.025, 0.075),
          size: Util.rand(7, 11)
        });
      }
    }

    resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (this.lastDpr === dpr && this.canvas.width === Math.floor(this.width * dpr)) return;
      this.dpr = dpr;
      this.lastDpr = dpr;
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    bindEvents() {
      window.addEventListener("resize", () => this.resizeCanvas());
      window.addEventListener("blur", () => {
        this.releaseKeys();
        if (this.state === "playing" || this.state === "ready") this.pause();
      });
      document.addEventListener("visibilitychange", () => {
        if (document.hidden && (this.state === "playing" || this.state === "ready")) {
          this.pause();
        }
      });

      window.addEventListener("keydown", (event) => this.onKeyDown(event));
      window.addEventListener("keyup", (event) => this.onKeyUp(event));

      this.canvas.addEventListener("pointermove", (event) => {
        this.updatePointer(event);
      });
      this.canvas.addEventListener("pointerdown", (event) => {
        this.updatePointer(event);
        this.input.pointerActive = true;
        if (this.state === "ready") {
          this.launchBall();
          event.preventDefault();
        } else if (this.state === "playing") {
          this.fireLaser();
        }
      });
      this.canvas.addEventListener("pointerup", () => {
        this.input.pointerActive = false;
      });
      this.canvas.addEventListener("pointercancel", () => {
        this.input.pointerActive = false;
      });
      this.canvas.addEventListener("pointerleave", () => {
        if (!Util.isTouchDevice()) this.input.pointerActive = false;
      });
    }

    updatePointer(event) {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width) return;
      const scaleX = this.width / rect.width;
      this.input.pointerX = (event.clientX - rect.left) * scaleX;
      this.input.pointerActive = true;
    }

    releaseKeys() {
      this.input.left = false;
      this.input.right = false;
      this.input.pointerActive = false;
    }

    onKeyDown(event) {
      if (this.state === "idle") return;
      const key = event.key;
      const lower = key.toLowerCase();

      if (key === "ArrowLeft" || lower === "a") {
        this.input.left = true;
        this.input.pointerActive = false;
        event.preventDefault();
      } else if (key === "ArrowRight" || lower === "d") {
        this.input.right = true;
        this.input.pointerActive = false;
        event.preventDefault();
      } else if (key === " " || key === "Spacebar") {
        if (this.state === "ready" || this.state === "playing") {
          event.preventDefault();
        }
        if (this.state === "ready") {
          this.launchBall();
        } else if (this.state === "playing") {
          this.fireLaser();
        }
      } else if (lower === "p" || key === "Escape") {
        if (this.state === "playing" || this.state === "ready" || this.state === "paused") {
          event.preventDefault();
          this.togglePause();
        }
      }
    }

    onKeyUp(event) {
      const key = event.key;
      const lower = key.toLowerCase();
      if (key === "ArrowLeft" || lower === "a") this.input.left = false;
      if (key === "ArrowRight" || lower === "d") this.input.right = false;
    }

    startLoop() {
      if (this.running) return;
      this.running = true;
      this.lastTimestamp = performance.now();
      const frame = (timestamp) => {
        if (!this.running) return;
        const dt = Math.min(0.034, Math.max(0, (timestamp - this.lastTimestamp) / 1000));
        this.lastTimestamp = timestamp;

        if (this.state === "playing" || this.state === "ready") {
          this.update(dt);
        } else if (this.state === "gameoverPending" || this.state === "victoryPending") {
          this.updateTransition(dt);
        }

        if (this.state !== "idle") this.draw();
        this.raf = window.requestAnimationFrame(frame);
      };
      this.raf = window.requestAnimationFrame(frame);
    }

    startRun() {
      this.audio && this.audio.setPaused(false);
      this.audio && this.audio.setScene("game");
      this.levelIndex = 0;
      this.score = 0;
      this.lives = STARTING_LIVES;
      this.combo = 0;
      this.comboTimer = 0;
      this.multiplier = 1;
      this.bestCombo = 0;
      this.bricksDestroyed = 0;
      this.powerupsCollected = 0;
      this.runTime = 0;
      this.runFinished = false;
      if (this.achievements) this.achievements.startRun();
      this.loadLevel(0);
    }

    loadLevel(index) {
      if (index >= WB.LEVELS.length) return;
      this.levelIndex = index;
      this.level = WB.LEVELS[index];

      this.balls.length = 0;
      this.bricks.length = 0;
      this.powerups.length = 0;
      this.lasers.length = 0;
      this.boss = null;
      this.particles.clear();
      this.clearDelay = -1;
      this.transitionTimer = 0;
      this.livesLostThisLevel = 0;
      this.introTimer = 2.4;
      this.bossWarning = this.level.boss ? 2.8 : 0;
      this.notice = null;
      this.deathParticleTimer = 0;
      this.shake = 0;
      this.flashAmount = 0;
      this.resetEffects();
      this.paddle.reset();
      this.buildBricks();
      this.createStuckBall();

      if (this.level.boss) {
        this.boss = new WB.Boss(this.level.boss);
        this.audio && this.audio.bossWarning();
      }

      this.audio && this.audio.setScene(this.level.boss ? "boss" : "game");
      this.state = "ready";
      this.emitHud();
      this.call("onLevelStart", {
        levelId: this.level.id,
        levelName: this.level.name,
        levelNumber: index + 1,
        totalLevels: WB.LEVELS.length,
        boss: Boolean(this.level.boss),
        score: this.score,
        lives: this.lives
      });
    }

    buildBricks() {
      if (!this.level || !this.level.rows.length) return;

      const areaWidth = BRICK_RIGHT - BRICK_LEFT;
      const brickWidth = (areaWidth - BRICK_GAP * (GRID_COLS - 1)) / GRID_COLS;

      this.level.rows.forEach((row, rowIndex) => {
        for (let col = 0; col < GRID_COLS; col += 1) {
          const char = row[col] || ".";
          if (char === "." || !WB.BRICK_TYPES[char]) continue;

          const x = BRICK_LEFT + col * (brickWidth + BRICK_GAP);
          const y = BRICK_TOP + rowIndex * (BRICK_HEIGHT + BRICK_ROW_GAP);
          this.bricks.push(new WB.Brick(x, y, brickWidth, BRICK_HEIGHT, char));
        }
      });
    }

    createStuckBall() {
      const ball = new WB.Ball(
        this.paddle.x + this.paddle.w * 0.5,
        this.paddle.y - 12,
        this.level ? this.level.baseSpeed : 340
      );
      ball.stuck = true;
      this.balls = [ball];
      this.effects.slow = 0;
      this.effects.laser = 0;
    }

    launchBall() {
      if (this.state !== "ready" || !this.balls.length) return;
      const ball = this.balls[0];
      if (!ball || !ball.stuck) return;

      const angle = Util.rand(-0.28, 0.28);
      ball.launch(angle);
      this.state = "playing";
      this.introTimer = 0;
      this.audio && this.audio.launch();
      this.particles.ring(ball.x, ball.y, "#27e7ff", 48, { life: 0.36, width: 2 });
      this.emitHud();
    }

    nextLevel() {
      if (this.state !== "levelclear") return;
      if (this.levelIndex + 1 >= WB.LEVELS.length) return;
      this.loadLevel(this.levelIndex + 1);
    }

    stop() {
      this.state = "idle";
      this.releaseKeys();
      this.audio && this.audio.setPaused(false);
      this.audio && this.audio.setScene("menu");
      this.balls.length = 0;
      this.bricks.length = 0;
      this.powerups.length = 0;
      this.lasers.length = 0;
      this.boss = null;
      this.particles.clear();
      this.notice = null;
      this.clearDelay = -1;
      this.transitionTimer = 0;
    }

    pause() {
      if (this.state !== "playing" && this.state !== "ready") return;
      this.pausedFrom = this.state;
      this.state = "paused";
      this.releaseKeys();
      this.audio && this.audio.setPaused(true);
      this.audio && this.audio.pause();
      this.call("onPause", true);
    }

    resume() {
      if (this.state !== "paused") return;
      this.state = this.pausedFrom || "playing";
      this.audio && this.audio.setPaused(false);
      this.call("onPause", false);
      this.emitHud();
    }

    togglePause() {
      if (this.state === "paused") this.resume();
      else this.pause();
    }

    resetEffects() {
      this.effects.expand = 0;
      this.effects.slow = 0;
      this.effects.laser = 0;
      this.paddle.setWidth(this.paddle.baseWidth);
      this.paddle.w = this.paddle.baseWidth;
    }

    update(dt) {
      this.time += dt;
      this.runTime += dt;
      this.introTimer = Math.max(0, this.introTimer - dt);
      this.bossWarning = Math.max(0, this.bossWarning - dt);
      this.shotCooldown = Math.max(0, this.shotCooldown - dt);
      this.wallSoundCooldown = Math.max(0, this.wallSoundCooldown - dt);
      this.shake = Util.damp(this.shake, 0, 8, dt);
      this.flashAmount = Math.max(0, this.flashAmount - dt * 2.6);

      if (this.notice) {
        this.notice.timer -= dt;
        if (this.notice.timer <= 0) this.notice = null;
      }

      if (this.combo > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) {
          this.combo = 0;
          this.multiplier = 1;
          this.emitHud();
        }
      }

      this.updateEffects(dt);
      this.updateBricks(dt);
      this.paddle.update(dt, this.input);

      if (this.state === "ready") {
        const ball = this.balls[0];
        if (ball && ball.stuck) {
          ball.x = this.paddle.x + this.paddle.w * 0.5;
          ball.y = this.paddle.y - ball.r - 4;
        }
        this.updateBoss(dt);
        this.particles.update(dt);
        this.updateHudTimer(dt);
        return;
      }

      if (this.state !== "playing") return;

      for (const ball of this.balls) {
        if (ball.alive && !ball.stuck) this.moveBall(ball, dt);
        if (ball.alive) ball.updateTrail(dt);
      }

      if (this.state !== "playing") {
        this.updateHudTimer(dt);
        return;
      }

      this.updateBoss(dt);
      this.updatePowerups(dt);
      this.updateLasers(dt);
      this.particles.update(dt);

      if (this.state !== "playing") {
        this.updateHudTimer(dt);
        return;
      }

      // Boss sectors end only through bossDefeated(); their defense bricks are optional.
      const breakableRemaining = this.bricks.some((brick) => brick.alive && !brick.unbreakable);
      if (!this.level.boss && !breakableRemaining && this.clearDelay < 0) {
        this.clearDelay = 1.05;
        this.shake = Math.max(this.shake, 5);
        this.particles.floatText(
          ARENA.width * 0.5,
          ARENA.height * 0.62,
          "SECTOR PURGED",
          "#48f5a4",
          { size: 22, life: 1.4, vy: -18 }
        );
      }

      const livingBalls = this.balls.filter((ball) => ball.alive);
      if (livingBalls.length === 0) {
        this.balls.length = 0;
        if (this.clearDelay < 0) {
          this.endLife();
          return;
        }
      } else {
        this.balls = livingBalls;
      }

      if (this.clearDelay >= 0) {
        this.clearDelay -= dt;
        if (this.clearDelay <= 0) {
          this.completeLevel();
          return;
        }
      }

      this.updateHudTimer(dt);
    }

    updateHudTimer(dt) {
      this.hudTimer -= dt;
      if (this.hudTimer <= 0) {
        this.hudTimer = 0.14;
        this.emitHud();
      }
    }

    updateEffects(dt) {
      if (this.effects.expand > 0) {
        this.effects.expand = Math.max(0, this.effects.expand - dt);
        if (this.effects.expand === 0) {
          this.paddle.setWidth(this.paddle.baseWidth);
          this.addNotice("WIDE LOAD EXPIRED", "#7c96bb", 0.8);
          this.emitHud();
        }
      }

      if (this.effects.slow > 0) {
        this.effects.slow = Math.max(0, this.effects.slow - dt);
        if (this.effects.slow === 0) this.emitHud();
      }

      if (this.effects.laser > 0) {
        this.effects.laser = Math.max(0, this.effects.laser - dt);
        if (this.effects.laser === 0) this.emitHud();
      }
    }

    updateBricks(dt) {
      for (const brick of this.bricks) {
        if (brick.alive) brick.update(dt);
      }
    }

    updateBoss(dt) {
      if (this.boss && !this.boss.dead) this.boss.update(dt);
    }

    updatePowerups(dt) {
      for (let i = this.powerups.length - 1; i >= 0; i -= 1) {
        const powerup = this.powerups[i];
        powerup.update(dt);
        if (powerup.y > this.height + 30) {
          this.powerups.splice(i, 1);
          continue;
        }

        if (Util.rectsOverlap(powerup.getRect(), this.paddle.getRect())) {
          this.powerups.splice(i, 1);
          this.collectPowerup(powerup);
        }
      }
    }

    updateLasers(dt) {
      for (let i = this.lasers.length - 1; i >= 0; i -= 1) {
        const laser = this.lasers[i];
        laser.update(dt);
        if (!laser.alive) {
          this.lasers.splice(i, 1);
          continue;
        }

        let hitSomething = false;

        for (const brick of this.bricks) {
          if (!brick.alive) continue;
          if (Util.rectsOverlap(laser.getRect(), brick.getRect())) {
            laser.alive = false;
            hitSomething = true;
            this.particles.spark(laser.x, laser.y, brick.type.color, 6, 0, -1);
            this.damageBrick(brick, 1, "laser", laser.x, laser.y);
            break;
          }
        }

        if (!hitSomething && this.boss && !this.boss.dead) {
          if (Util.rectsOverlap(laser.getRect(), this.boss.getRect())) {
            laser.alive = false;
            hitSomething = true;
            this.damageBoss(this.level.boss.laserDamage || 1, "laser", laser.x, laser.y + laser.h);
          }
        }

        if (!laser.alive) this.lasers.splice(i, 1);
      }
    }

    moveBall(ball, dt) {
      const slowScale = this.effects.slow > 0 ? 0.6 : 1;
      const frameX = ball.vx * slowScale * dt;
      const frameY = ball.vy * slowScale * dt;
      const distance = Math.hypot(frameX, frameY);
      const stepLength = ball.r * 0.6;
      const steps = Math.min(9, Math.max(1, Math.ceil(distance / stepLength)));
      const stepDt = dt / steps;

      for (let step = 0; step < steps; step += 1) {
        ball.x += ball.vx * slowScale * stepDt;
        ball.y += ball.vy * slowScale * stepDt;

        if (ball.x - ball.r < ARENA.left) {
          ball.x = ARENA.left + ball.r;
          ball.vx = Math.abs(ball.vx);
          this.playWallSound();
          this.particles.spark(ARENA.left, ball.y, "#27e7ff", 3, 1, 0);
        } else if (ball.x + ball.r > ARENA.right) {
          ball.x = ARENA.right - ball.r;
          ball.vx = -Math.abs(ball.vx);
          this.playWallSound();
          this.particles.spark(ARENA.right, ball.y, "#27e7ff", 3, -1, 0);
        }

        if (ball.y - ball.r < ARENA.top) {
          ball.y = ARENA.top + ball.r;
          ball.vy = Math.abs(ball.vy);
          this.playWallSound();
          this.particles.spark(ball.x, ARENA.top, "#27e7ff", 3, 0, 1);
        }

        if (ball.y - ball.r > this.height) {
          ball.alive = false;
          this.particles.burst(ball.x, this.height - 4, "#ff456b", {
            count: 11,
            speed: 130,
            glyphs: false,
            life: 0.45
          });
          break;
        }

        if (this.resolvePaddle(ball)) {
          this.normalizeBall(ball);
        }

        let brickHit = false;
        for (const brick of this.bricks) {
          if (!brick.alive) continue;
          const collision = Util.circleRect(ball, brick.getRect());
          if (!collision) continue;

          this.resolveBallCollision(ball, collision);
          this.damageBrick(brick, 1, "ball", ball.x, ball.y);
          brickHit = true;
          break;
        }

        if (!brickHit && this.boss && !this.boss.dead) {
          const collision = Util.circleRect(ball, this.boss.getRect());
          if (collision) {
            this.resolveBallCollision(ball, collision);
            this.damageBoss(this.level.boss.ballDamage || 7, "ball", ball.x, ball.y);
          }
        }

        if (!ball.alive) break;
      }

      this.normalizeBall(ball);
    }

    resolveBallCollision(ball, collision) {
      ball.x += collision.nx * (collision.penetration + 0.35);
      ball.y += collision.ny * (collision.penetration + 0.35);
      const dot = ball.vx * collision.nx + ball.vy * collision.ny;
      if (dot < 0) {
        ball.vx -= 2 * dot * collision.nx;
        ball.vy -= 2 * dot * collision.ny;
      }
    }

    normalizeBall(ball) {
      const speed = Math.max(1, Math.hypot(ball.vx, ball.vy));
      const minVertical = speed * 0.24;
      const minHorizontal = speed * 0.1;

      if (Math.abs(ball.vy) < minVertical) {
        ball.vy = (ball.vy >= 0 ? 1 : -1) * minVertical;
      }
      if (Math.abs(ball.vx) < minHorizontal) {
        ball.vx = (ball.vx >= 0 ? 1 : -1) * minHorizontal;
      }

      const normalized = Math.hypot(ball.vx, ball.vy) || 1;
      ball.vx = (ball.vx / normalized) * speed;
      ball.vy = (ball.vy / normalized) * speed;
    }

    resolvePaddle(ball) {
      if (ball.vy <= 0) return false;
      const rect = this.paddle.getRect();
      if (
        ball.y + ball.r < rect.y ||
        ball.y - ball.r > rect.y + rect.h ||
        ball.x + ball.r < rect.x ||
        ball.x - ball.r > rect.x + rect.w
      ) {
        return false;
      }

      const offset = Util.clamp((ball.x - (rect.x + rect.w * 0.5)) / (rect.w * 0.5), -1, 1);
      const angle = offset * Math.PI * 0.43;
      const currentSpeed = Math.hypot(ball.vx, ball.vy);
      const speed = Math.min(ball.baseSpeed * 1.45, Math.max(ball.baseSpeed, currentSpeed + 5));

      ball.speed = speed;
      ball.vx = Math.sin(angle) * speed + this.paddle.vx * 0.09;
      ball.vy = -Math.abs(Math.cos(angle) * speed);
      ball.y = rect.y - ball.r - 0.65;

      this.paddle.glow = 1;
      this.audio && this.audio.paddleHit();
      this.particles.spark(ball.x, rect.y, "#8df8ff", 8, 0, -1);
      this.particles.ring(ball.x, rect.y, "#27e7ff", 28, { life: 0.24, width: 1 });
      return true;
    }

    playWallSound() {
      if (this.wallSoundCooldown <= 0) {
        this.audio && this.audio.wallHit();
        this.wallSoundCooldown = 0.05;
      }
    }

    damageBrick(brick, damage, source, hitX, hitY) {
      if (!brick.alive) return;
      if (brick.unbreakable) {
        this.particles.spark(hitX || brick.x + brick.w * 0.5, hitY || brick.y + brick.h * 0.5, brick.type.color, 4, 0, -1);
        this.audio && this.audio.wallHit();
        return;
      }

      const result = brick.hit(damage);
      if (!result.hit) return;

      const centerX = brick.x + brick.w * 0.5;
      const centerY = brick.y + brick.h * 0.5;

      if (result.destroyed) {
        this.destroyBrick(brick, source === "laser", 0);
      } else {
        this.score += Math.round(5 * this.multiplier);
        this.particles.spark(centerX, centerY, brick.type.color, 6, 0, -1);
        this.audio && this.audio.brickHit();
        this.emitHud();
      }
    }

    destroyBrick(brick, byLaser, chainDepth) {
      if (brick.destroyHandled) return;
      brick.destroyHandled = true;

      const centerX = brick.x + brick.w * 0.5;
      const centerY = brick.y + brick.h * 0.5;
      const color = brick.type.color;
      const depth = chainDepth || 0;

      this.combo += 1;
      this.comboTimer = COMBO_WINDOW;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      this.multiplier = 1 + Math.min(9, Math.floor(this.combo / 5));
      this.bricksDestroyed += 1;

      const points = Math.round(brick.type.score * this.multiplier);
      this.score += points;

      this.particles.burst(centerX, centerY, color, {
        count: brick.type.explosive ? 38 : 20,
        speed: brick.type.explosive ? 260 : 175,
        life: 1
      });
      this.particles.ring(centerX, centerY, color, brick.type.explosive ? 128 : 45, {
        life: brick.type.explosive ? 0.6 : 0.32,
        width: brick.type.explosive ? 3 : 1.4
      });
      this.particles.floatText(centerX, centerY, `+${points}`, color, {
        size: 12,
        life: 0.75,
        vy: -38
      });

      this.shake = Math.max(this.shake, brick.type.explosive ? 11 : 3.2);
      this.audio && this.audio.brickBreak();

      if (brick.type.explosive) {
        this.detonate(brick, depth);
      }

      if (brick.type.power || Math.random() < brick.type.dropChance) {
        const powerType = WB.randomPowerupType();
        this.powerups.push(new WB.PowerUp(powerType, centerX, centerY));
        this.particles.ring(centerX, centerY, POWERUPS[powerType].color, 30, { life: 0.35, width: 1 });
      }

      if (this.achievements) {
        this.achievements.handleEvent("brickDestroyed", {
          type: brick.char,
          byLaser: Boolean(byLaser),
          count: this.bricksDestroyed
        });
        this.achievements.handleEvent("combo", { combo: this.combo, multiplier: this.multiplier });
        this.achievements.handleEvent("score", { score: this.score });
      }

      this.emitHud();
    }

    detonate(sourceBrick, depth) {
      if (depth > 4) return;
      const centerX = sourceBrick.x + sourceBrick.w * 0.5;
      const centerY = sourceBrick.y + sourceBrick.h * 0.5;
      const radius = sourceBrick.type.blastRadius || 120;

      this.audio && this.audio.explosion();
      this.particles.ring(centerX, centerY, "#ffe45e", radius, { life: 0.65, width: 4 });
      this.particles.ring(centerX, centerY, "#ff3d9f", radius * 0.7, { life: 0.42, width: 2 });
      this.flashColor = "255, 228, 94";
      this.flashAmount = Math.max(this.flashAmount, 0.24);
      this.shake = Math.max(this.shake, 14);

      const targets = this.bricks.filter((brick) => {
        if (brick === sourceBrick || !brick.alive || brick.unbreakable) return false;
        const bx = brick.x + brick.w * 0.5;
        const by = brick.y + brick.h * 0.5;
        return Math.hypot(bx - centerX, by - centerY) <= radius;
      });

      for (const brick of targets) {
        const result = brick.hit(2);
        if (result.destroyed) {
          this.destroyBrick(brick, false, depth + 1);
        } else {
          this.particles.spark(
            brick.x + brick.w * 0.5,
            brick.y + brick.h * 0.5,
            brick.type.color,
            5,
            0,
            -1
          );
        }
      }
    }

    damageBoss(damage, source, hitX, hitY) {
      if (!this.boss || this.boss.dead) return;
      const result = this.boss.hit(damage);
      if (!result.damage) return;

      const centerX = this.boss.x + this.boss.w * 0.5;
      const centerY = this.boss.y + this.boss.h + 10;
      this.score += Math.round(25 * this.multiplier);
      this.shake = Math.max(this.shake, 7.5);
      this.flashColor = "255, 69, 107";
      this.flashAmount = Math.max(this.flashAmount, 0.14);
      this.particles.burst(hitX || centerX, hitY || centerY, "#ff456b", {
        count: 16,
        speed: 190,
        life: 0.8
      });
      this.particles.ring(hitX || centerX, hitY || centerY, "#ff7358", 60, { life: 0.4, width: 2 });
      this.audio && this.audio.bossHit();
      if (this.achievements) this.achievements.handleEvent("score", { score: this.score });

      if (result.phaseChanged) this.handleBossPhase(result.phase);
      if (result.dead) this.bossDefeated();
      this.emitHud();
    }

    handleBossPhase(phase) {
      this.audio && this.audio.bossPhase();
      this.shake = Math.max(this.shake, 12);
      this.flashColor = "255, 69, 107";
      this.flashAmount = Math.max(this.flashAmount, 0.3);

      if (phase === 2) {
        this.addNotice("FIREWALL DEPLOYED", "#ff9f43", 1.4);
        this.spawnDefenseBricks("F", 4, 318);
      } else if (phase === 3) {
        this.addNotice("SYSTEM OVERDRIVE", "#ff3d9f", 1.4);
        this.spawnDefenseBricks("X", 2, 354);
        this.spawnDefenseBricks("P", 2, 354);
      }

      for (let i = 0; i < 4; i += 1) {
        const bx = this.boss.x + Util.rand(20, this.boss.w - 20);
        const by = this.boss.y + Util.rand(30, this.boss.h - 20);
        this.particles.burst(bx, by, i % 2 === 0 ? "#ff456b" : "#ff9f43", { count: 7, speed: 120, glyphs: false });
      }
      this.emitHud();
    }

    spawnDefenseBricks(char, count, y) {
      const width = 76;
      const height = 26;
      const gap = 17;
      const totalWidth = count * width + (count - 1) * gap;
      const startX = (ARENA.width - totalWidth) * 0.5;

      for (let i = 0; i < count; i += 1) {
        const brick = new WB.Brick(startX + i * (width + gap), y, width, height, char);
        if (char === "P") brick.type = { ...WB.BRICK_TYPES.P };
        this.bricks.push(brick);
      }
    }

    bossDefeated() {
      if (this.state !== "playing") return;
      this.state = "victoryPending";
      this.transitionTimer = 2.3;
      this.deathParticleTimer = 0;
      this.score += 5000;
      this.combo = 0;
      this.multiplier = 1;
      this.balls.length = 0;
      this.lasers.length = 0;
      this.powerups.length = 0;
      this.shake = 24;
      this.flashColor = "255, 69, 107";
      this.flashAmount = 0.7;
      this.audio && this.audio.explosion();
      this.audio && this.audio.bossWarning();

      if (this.boss) {
        const centerX = this.boss.x + this.boss.w * 0.5;
        const centerY = this.boss.y + this.boss.h * 0.5;
        this.particles.burst(centerX, centerY, "#ff456b", {
          count: 80,
          speed: 420,
          life: 1.6
        });
        this.particles.ring(centerX, centerY, "#ff456b", 280, { life: 1.1, width: 5 });
        this.particles.ring(centerX, centerY, "#ffe45e", 200, { life: 0.8, width: 3 });
        this.particles.floatText(centerX, centerY, "MAINFRAME DELETED", "#ffe45e", {
          size: 24,
          life: 2,
          vy: -20
        });
      }

      if (this.achievements) {
        this.achievements.handleEvent("bossDefeated", {});
        this.achievements.handleEvent("score", { score: this.score });
      }
      this.emitHud();
    }

    collectPowerup(powerup) {
      const def = powerup.def;
      this.powerupsCollected += 1;
      this.score += 50;
      this.audio && this.audio.powerup();
      this.shake = Math.max(this.shake, 3);
      this.particles.ring(powerup.x, powerup.y, def.color, 58, { life: 0.4, width: 2 });
      this.particles.burst(powerup.x, powerup.y, def.color, { count: 12, speed: 120, life: 0.7 });
      this.particles.floatText(powerup.x, powerup.y - 12, def.name, def.color, {
        size: 12,
        life: 1.05,
        vy: -36
      });
      this.addNotice(def.name, def.color, 0.9);

      switch (powerup.type) {
        case "expand":
          this.effects.expand = def.duration;
          this.paddle.setWidth(this.paddle.baseWidth * 1.45);
          break;
        case "slow":
          this.effects.slow = def.duration;
          break;
        case "laser":
          this.effects.laser = def.duration;
          break;
        case "multiball":
          this.spawnMultiball();
          break;
        case "life":
          this.lives = Math.min(MAX_LIVES, this.lives + 1);
          break;
        default:
          break;
      }

      if (this.achievements) {
        this.achievements.handleEvent("powerupCollected", {
          type: powerup.type,
          count: this.powerupsCollected
        });
        this.achievements.handleEvent("score", { score: this.score });
      }
      this.emitHud();
    }

    spawnMultiball() {
      const candidates = this.balls.filter((ball) => ball.alive && !ball.stuck);
      const source = candidates[0] || this.balls[0];
      if (!source) return;

      const sourceAngle = Math.atan2(source.vx, -source.vy);
      const angles = [sourceAngle - 0.38, sourceAngle + 0.38];

      for (const angle of angles) {
        const ball = new WB.Ball(source.x, source.y, source.speed);
        ball.stuck = false;
        ball.vx = Math.sin(angle) * source.speed;
        ball.vy = -Math.cos(angle) * source.speed;
        this.balls.push(ball);
        this.particles.ring(ball.x, ball.y, "#9d5cff", 34, { life: 0.3, width: 1.5 });
      }

      this.addNotice("CORES SPLIT", "#9d5cff", 0.8);
      if (this.achievements) {
        this.achievements.handleEvent("multiball", {
          count: this.balls.filter((ball) => ball.alive).length
        });
      }
    }

    fireLaser() {
      if (this.state !== "playing" || this.effects.laser <= 0 || this.shotCooldown > 0) return;
      this.shotCooldown = 0.22;
      const rect = this.paddle.getRect();
      this.lasers.push(new WB.LaserBullet(rect.x + 11, rect.y - 8));
      this.lasers.push(new WB.LaserBullet(rect.x + rect.w - 11, rect.y - 8));
      this.audio && this.audio.laser();
      this.particles.spark(rect.x + 11, rect.y - 6, "#ff456b", 5, 0, -1);
      this.particles.spark(rect.x + rect.w - 11, rect.y - 6, "#ff456b", 5, 0, -1);
    }

    endLife() {
      this.lives -= 1;
      this.livesLostThisLevel += 1;
      this.combo = 0;
      this.multiplier = 1;
      this.comboTimer = 0;
      this.resetEffects();
      this.powerups.length = 0;
      this.lasers.length = 0;
      this.shake = Math.max(this.shake, 13);
      this.flashColor = "255, 69, 107";
      this.flashAmount = 0.34;
      this.audio && this.audio.lifeLost();
      this.particles.burst(ARENA.width * 0.5, this.height - 12, "#ff456b", {
        count: 30,
        speed: 250,
        life: 0.8
      });
      this.emitHud();

      if (this.lives <= 0) {
        this.state = "gameoverPending";
        this.transitionTimer = 1.15;
        this.audio && this.audio.gameOver();
        return;
      }

      this.createStuckBall();
      this.state = "ready";
      this.introTimer = 0;
      this.addNotice("CORE LOST // RELAUNCH", "#ff456b", 1.25);
      this.emitHud();
    }

    completeLevel() {
      if (this.state !== "playing") return;
      this.state = "levelclear";
      this.clearDelay = -1;
      this.releaseKeys();
      this.audio && this.audio.levelClear();

      if (this.achievements) {
        this.achievements.handleEvent("levelClear", {
          levelId: this.level.id,
          livesLost: this.livesLostThisLevel,
          score: this.score
        });
        this.achievements.handleEvent("score", { score: this.score });
      }

      this.particles.ring(ARENA.width * 0.5, this.height * 0.5, "#48f5a4", 280, { life: 1, width: 3 });
      this.particles.burst(ARENA.width * 0.5, this.height * 0.45, "#48f5a4", {
        count: 50,
        speed: 300,
        life: 1.4
      });

      const nextLevel = WB.LEVELS[this.levelIndex + 1];
      this.call("onLevelClear", {
        levelId: this.level.id,
        levelName: this.level.name,
        levelNumber: this.levelIndex + 1,
        score: this.score,
        bestCombo: this.bestCombo,
        bricksDestroyed: this.bricksDestroyed,
        powerupsCollected: this.powerupsCollected,
        time: this.runTime,
        lives: this.lives,
        nextLevelName: nextLevel ? nextLevel.name : null
      });
      this.emitHud();
    }

    updateTransition(dt) {
      this.time += dt;
      this.shake = Util.damp(this.shake, 0, 5, dt);
      this.flashAmount = Math.max(0, this.flashAmount - dt * 1.8);
      this.particles.update(dt);

      if (this.state === "victoryPending") {
        this.deathParticleTimer -= dt;
        if (this.deathParticleTimer <= 0 && this.boss) {
          this.deathParticleTimer = 0.12;
          this.particles.burst(
            this.boss.x + Util.rand(0, this.boss.w),
            this.boss.y + Util.rand(0, this.boss.h),
            Math.random() > 0.5 ? "#ff456b" : "#ffe45e",
            { count: 8, speed: 210, glyphs: true, life: 1 }
          );
        }
      }

      this.transitionTimer -= dt;
      if (this.transitionTimer > 0) return;

      if (this.state === "gameoverPending") {
        this.state = "gameover";
        this.finalizeRun(false);
      } else if (this.state === "victoryPending") {
        this.state = "victory";
        if (this.boss) this.boss.visible = false;
        this.finalizeRun(true);
      }
    }

    finalizeRun(victory) {
      if (this.runFinished) return;
      this.runFinished = true;
      this.releaseKeys();

      if (this.achievements && victory) {
        this.achievements.handleEvent("victory", { score: this.score });
      }

      const summary = {
        score: this.score,
        level: this.levelIndex + 1,
        levelName: this.level ? this.level.name : "",
        victory,
        bestCombo: this.bestCombo,
        bricksDestroyed: this.bricksDestroyed,
        powerupsCollected: this.powerupsCollected,
        time: this.runTime,
        lives: Math.max(0, this.lives)
      };

      this.emitHud();

      if (victory) {
        this.audio && this.audio.victory();
        this.call("onVictory", summary);
      } else {
        this.call("onGameOver", summary);
      }
    }

    emitHud() {
      const effects = [];
      if (this.effects.expand > 0) {
        effects.push({ type: "expand", label: "WIDE", remaining: this.effects.expand });
      }
      if (this.effects.slow > 0) {
        effects.push({ type: "slow", label: "SLOW", remaining: this.effects.slow });
      }
      if (this.effects.laser > 0) {
        effects.push({ type: "laser", label: "LASER", remaining: this.effects.laser });
      }
      const activeBalls = this.balls.filter((ball) => ball.alive).length;
      if (activeBalls > 1) {
        effects.push({ type: "multiball", label: `CORES x${activeBalls}`, remaining: 0 });
      }

      const statusMap = {
        ready: "AWAITING DEPLOYMENT",
        playing: this.level && this.level.boss ? "BOSS NODE ACTIVE" : "CONNECTION ACTIVE",
        paused: "PROCESS SUSPENDED",
        levelclear: "SECTOR PURGED",
        gameover: "CONNECTION LOST",
        victory: "MAINFRAME OFFLINE",
        gameoverPending: "SIGNAL COLLAPSING",
        victoryPending: "MAINFRAME OFFLINE"
      };

      this.call("onHud", {
        score: this.score,
        lives: this.lives,
        levelNumber: this.levelIndex + 1,
        totalLevels: WB.LEVELS.length,
        levelName: this.level ? this.level.name : "",
        combo: this.combo,
        multiplier: this.multiplier,
        effects,
        state: this.state,
        status: statusMap[this.state] || "CONNECTION ACTIVE",
        boss: this.boss
          ? {
              name: this.boss.name,
              ratio: this.boss.getDamageRatio(),
              phase: this.boss.phase,
              dead: this.boss.dead
            }
          : null
      });
    }

    addNotice(text, color, duration) {
      this.notice = {
        text,
        color,
        timer: duration || 1,
        max: duration || 1
      };
    }

    draw() {
      const ctx = this.ctx;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.width, this.height);
      this.drawBackground(ctx);

      ctx.save();
      if (this.shake > 0.2) {
        ctx.translate(Util.rand(-this.shake, this.shake) * 0.45, Util.rand(-this.shake, this.shake) * 0.45);
      }

      this.drawArena(ctx);

      for (const brick of this.bricks) {
        brick.draw(ctx, this.time);
      }

      if (this.boss && this.boss.visible) {
        this.boss.draw(ctx);
      }

      for (const powerup of this.powerups) {
        powerup.draw(ctx);
      }

      for (const laser of this.lasers) {
        laser.draw(ctx);
      }

      this.paddle.draw(ctx, this.effects.laser > 0);

      for (const ball of this.balls) {
        if (ball.alive) ball.draw(ctx);
      }

      this.particles.draw(ctx);
      this.drawNotice(ctx);
      this.drawStateOverlay(ctx);
      ctx.restore();

      if (this.flashAmount > 0) {
        ctx.fillStyle = `rgba(${this.flashColor}, ${Math.min(0.4, this.flashAmount)})`;
        ctx.fillRect(0, 0, this.width, this.height);
      }

      this.drawFrameOverlay(ctx);
    }

    drawBackground(ctx) {
      const gradient = ctx.createLinearGradient(0, 0, 0, this.height);
      gradient.addColorStop(0, "#040a1b");
      gradient.addColorStop(0.55, "#050d20");
      gradient.addColorStop(1, "#020611");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, this.width, this.height);

      const glow = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.35,
        30,
        this.width * 0.5,
        this.height * 0.45,
        this.width * 0.75
      );
      glow.addColorStop(0, "rgba(17, 77, 129, 0.16)");
      glow.addColorStop(0.42, "rgba(35, 31, 126, 0.075)");
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, this.width, this.height);

      ctx.save();
      ctx.strokeStyle = "rgba(41, 145, 190, 0.065)";
      ctx.lineWidth = 1;
      const gridOffset = (this.time * 8) % 48;
      for (let x = 0; x <= this.width; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, ARENA.top);
        ctx.lineTo(x, this.height);
        ctx.stroke();
      }
      for (let y = ARENA.top - 48 + gridOffset; y <= this.height; y += 48) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(this.width, y);
        ctx.stroke();
      }
      ctx.restore();

      for (const star of this.stars) {
        const y = ARENA.top + ((star.y - ARENA.top + this.time * star.speed) % (this.height - ARENA.top));
        ctx.globalAlpha = star.alpha * (0.7 + Math.sin(this.time + star.x) * 0.3);
        ctx.fillStyle = star.drift > 0 ? "#6bd7ff" : "#8d7bff";
        ctx.fillRect(star.x, y, star.size, star.size);
      }
      ctx.globalAlpha = 1;

      for (const drop of this.codeRain) {
        const y = ARENA.top + ((drop.y + this.time * drop.speed) % (this.height - ARENA.top));
        ctx.globalAlpha = drop.alpha;
        ctx.fillStyle = "#54e5ff";
        ctx.font = `${drop.size}px "Share Tech Mono", monospace`;
        ctx.textAlign = "center";
        ctx.fillText(drop.glyph, drop.x, y);
      }
      ctx.globalAlpha = 1;

      const sweepY = ARENA.top + ((this.time * 46) % (this.height - ARENA.top));
      const sweep = ctx.createLinearGradient(0, sweepY - 28, 0, sweepY + 28);
      sweep.addColorStop(0, "rgba(39, 231, 255, 0)");
      sweep.addColorStop(0.5, "rgba(39, 231, 255, 0.035)");
      sweep.addColorStop(1, "rgba(39, 231, 255, 0)");
      ctx.fillStyle = sweep;
      ctx.fillRect(ARENA.left, sweepY - 28, ARENA.right - ARENA.left, 56);
    }

    drawArena(ctx) {
      const time = this.time;
      const left = ARENA.left;
      const right = ARENA.right;
      const top = ARENA.top;

      ctx.save();
      ctx.strokeStyle = "rgba(39, 231, 255, 0.24)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, top);
      ctx.lineTo(right, top);
      ctx.stroke();

      const leftGlow = ctx.createLinearGradient(left - 7, 0, left + 7, 0);
      leftGlow.addColorStop(0, "rgba(39, 231, 255, 0)");
      leftGlow.addColorStop(0.5, "rgba(39, 231, 255, 0.22)");
      leftGlow.addColorStop(1, "rgba(39, 231, 255, 0)");
      ctx.fillStyle = leftGlow;
      ctx.fillRect(left - 7, top, 14, this.height - top);

      const rightGlow = ctx.createLinearGradient(right - 7, 0, right + 7, 0);
      rightGlow.addColorStop(0, "rgba(157, 92, 255, 0)");
      rightGlow.addColorStop(0.5, "rgba(157, 92, 255, 0.2)");
      rightGlow.addColorStop(1, "rgba(157, 92, 255, 0)");
      ctx.fillStyle = rightGlow;
      ctx.fillRect(right - 7, top, 14, this.height - top);

      for (let y = top + 18; y < this.height - 40; y += 32) {
        ctx.fillStyle = "rgba(39, 231, 255, 0.22)";
        ctx.fillRect(left - 3, y, 6, 9);
        ctx.fillStyle = "rgba(157, 92, 255, 0.2)";
        ctx.fillRect(right - 3, y, 6, 9);
      }

      const dangerY = ARENA.deathLine;
      const dangerGradient = ctx.createLinearGradient(0, dangerY - 18, 0, dangerY + 8);
      dangerGradient.addColorStop(0, "rgba(255, 69, 107, 0)");
      dangerGradient.addColorStop(0.7, "rgba(255, 69, 107, 0.045)");
      dangerGradient.addColorStop(1, "rgba(255, 69, 107, 0.16)");
      ctx.fillStyle = dangerGradient;
      ctx.fillRect(left, dangerY - 18, right - left, 26);

      const pulse = 0.35 + Math.sin(time * 3.5) * 0.16;
      ctx.strokeStyle = `rgba(255, 69, 107, ${pulse})`;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(left, dangerY);
      ctx.lineTo(right, dangerY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = `rgba(255, 69, 107, ${pulse + 0.12})`;
      ctx.font = '8px "Share Tech Mono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("FATAL DROP ZONE", this.width * 0.5, dangerY + 9);

      ctx.fillStyle = "rgba(125, 168, 206, 0.2)";
      ctx.font = '8px "Share Tech Mono", monospace';
      ctx.textAlign = "left";
      ctx.fillText(`NODE_0${this.levelIndex + 1}`, left + 5, top + 12);
      ctx.textAlign = "right";
      ctx.fillText("WEB_BREAKER", right - 5, top + 12);
      ctx.restore();
    }

    drawNotice(ctx) {
      if (!this.notice) return;
      const progress = this.notice.timer / this.notice.max;
      const alpha = Math.min(1, progress * 2.6);
      const y = 356;
      const width = Math.min(360, ctx.measureText(this.notice.text).width + 20);
      const textWidth = ctx.measureText(this.notice.text).width;
      void width;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "rgba(4, 11, 27, 0.74)";
      ctx.strokeStyle = Util.hexToRgba(this.notice.color, 0.52);
      ctx.lineWidth = 1;
      const boxWidth = Math.max(220, textWidth + 80);
      Util.roundedRectPath(ctx, this.width * 0.5 - boxWidth * 0.5, y - 18, boxWidth, 36, 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = this.notice.color;
      ctx.font = '700 11px "Share Tech Mono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(this.notice.text, this.width * 0.5, y + 1);

      ctx.fillStyle = Util.hexToRgba(this.notice.color, 0.65);
      ctx.fillRect(this.width * 0.5 - boxWidth * 0.5 + 8, y + 15, (boxWidth - 16) * alpha, 1);
      ctx.restore();
    }

    drawStateOverlay(ctx) {
      if (this.state === "ready") {
        const ball = this.balls[0];
        if (ball) {
          const pulse = 0.55 + Math.sin(this.time * 4.5) * 0.25;
          ctx.save();
          ctx.globalAlpha = pulse;
          ctx.strokeStyle = "#27e7ff";
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 6]);
          ctx.beginPath();
          ctx.moveTo(ball.x, ball.y - 16);
          ctx.lineTo(ball.x, ball.y - 86);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.beginPath();
          ctx.arc(ball.x, ball.y, ball.r + 10 + Math.sin(this.time * 4) * 3, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        if (this.introTimer > 0) {
          const fadeIn = Util.clamp((2.4 - this.introTimer) * 2.5, 0, 1);
          const fadeOut = Util.clamp(this.introTimer * 1.5, 0, 1);
          const alpha = Math.min(fadeIn, fadeOut);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.textAlign = "center";
          ctx.fillStyle = "rgba(39, 231, 255, 0.7)";
          ctx.font = '10px "Share Tech Mono", monospace';
          ctx.fillText(`SECTOR 0${this.levelIndex + 1} // INCOMING`, this.width * 0.5, 381);
          ctx.fillStyle = "rgba(234, 247, 255, 0.95)";
          ctx.font = '900 29px "Orbitron", sans-serif';
          ctx.fillText(this.level.name, this.width * 0.5, 411);
          ctx.fillStyle = "rgba(124, 150, 187, 0.7)";
          ctx.font = '9px "Share Tech Mono", monospace';
          ctx.fillText(this.level.subtitle, this.width * 0.5, 431);
          ctx.restore();
        }

        const prompt = Util.isTouchDevice()
          ? "TAP TO DEPLOY DATA CORE"
          : "CLICK OR PRESS SPACE TO DEPLOY";
        const alpha = 0.55 + Math.sin(this.time * 3.4) * 0.22;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "#bfefff";
        ctx.font = '700 11px "Share Tech Mono", monospace';
        ctx.textAlign = "center";
        ctx.fillText(prompt, this.width * 0.5, 478);
        ctx.strokeStyle = "rgba(39, 231, 255, 0.28)";
        ctx.beginPath();
        ctx.moveTo(this.width * 0.5 - 88, 489);
        ctx.lineTo(this.width * 0.5 + 88, 489);
        ctx.stroke();
        ctx.restore();
      }

      if (this.clearDelay > 0) {
        const alpha = 0.45 + Math.sin(this.time * 7) * 0.18;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "#48f5a4";
        ctx.font = '900 27px "Orbitron", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText("SECTOR PURGED", this.width * 0.5, 405);
        ctx.restore();
      }

      if (this.bossWarning > 0 && this.level && this.level.boss) {
        const alpha = 0.5 + Math.sin(this.time * 8) * 0.35;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "#ff456b";
        ctx.font = '700 12px "Share Tech Mono", monospace';
        ctx.textAlign = "center";
        ctx.fillText("WARNING // OMNICORP MAINFRAME DETECTED", this.width * 0.5, 342);
        ctx.restore();
      }

      if (this.state === "victoryPending") {
        const alpha = 0.48 + Math.sin(this.time * 6) * 0.2;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "#ffe45e";
        ctx.font = '900 28px "Orbitron", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText("MAINFRAME OFFLINE", this.width * 0.5, 405);
        ctx.restore();
      }
    }

    drawFrameOverlay(ctx) {
      const vignette = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.5,
        this.width * 0.3,
        this.width * 0.5,
        this.height * 0.5,
        this.width * 0.72
      );
      vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
      vignette.addColorStop(1, "rgba(0, 2, 10, 0.55)");
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, this.width, this.height);

      ctx.save();
      ctx.globalAlpha = 0.045;
      ctx.fillStyle = "#27e7ff";
      for (let y = 0; y < this.height; y += 4) {
        ctx.fillRect(0, y, this.width, 1);
      }
      ctx.restore();
    }
  }

  WB.Game = Game;
})();
