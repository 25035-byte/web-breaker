(function () {
  "use strict";

  const WB = (window.WB = window.WB || {});
  const { Util, BRICK_TYPES } = WB;

  const ARENA = {
    width: 960,
    height: 600,
    left: 24,
    right: 936,
    top: 54,
    deathLine: 590
  };

  function drawLabel(ctx, text, x, y, color, size, align) {
    ctx.fillStyle = color;
    ctx.font = `700 ${size || 9}px "Share Tech Mono", monospace`;
    ctx.textAlign = align || "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y);
  }

  class Brick {
    constructor(x, y, w, h, char) {
      const def = BRICK_TYPES[char];
      this.char = char;
      this.type = def;
      this.x = x;
      this.y = y;
      this.w = w;
      this.h = h;
      this.maxHp = def.hp;
      this.hp = def.hp;
      this.unbreakable = Boolean(def.unbreakable);
      this.alive = true;
      this.destroyHandled = false;
      this.flash = 0;
      this.seed = Math.random() * 1000;
      this.jitterX = 0;
      this.jitterY = 0;
    }

    hit(damage) {
      if (!this.alive || this.unbreakable) {
        return { hit: false, destroyed: false };
      }
      this.hp -= damage;
      this.flash = 0.13;
      this.jitterX = Util.rand(-1.6, 1.6);
      this.jitterY = Util.rand(-1.2, 1.2);
      if (this.hp <= 0) {
        this.alive = false;
        return { hit: true, destroyed: true };
      }
      return { hit: true, destroyed: false };
    }

    update(dt) {
      this.flash = Math.max(0, this.flash - dt);
      this.jitterX = Util.damp(this.jitterX, 0, 20, dt);
      this.jitterY = Util.damp(this.jitterY, 0, 20, dt);
    }

    getRect() {
      return {
        x: this.x,
        y: this.y,
        w: this.w,
        h: this.h
      };
    }

    draw(ctx, time) {
      if (!this.alive) return;

      const color = this.type.color;
      const x = this.x + this.jitterX;
      const y = this.y + this.jitterY;
      const radius = 2.5;

      ctx.save();

      const gradient = ctx.createLinearGradient(x, y, x, y + this.h);
      gradient.addColorStop(0, Util.hexToRgba(color, 0.25));
      gradient.addColorStop(0.45, Util.hexToRgba(color, 0.11));
      gradient.addColorStop(1, "rgba(4, 10, 26, 0.82)");

      if (this.type.power) {
        const pulse = 0.5 + Math.sin(time * 4 + this.seed) * 0.2;
        ctx.shadowColor = color;
        ctx.shadowBlur = 13 + pulse * 7;
      } else if (this.type.explosive) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 8;
      }

      ctx.fillStyle = gradient;
      ctx.strokeStyle = this.unbreakable
        ? Util.hexToRgba(color, 0.45)
        : Util.hexToRgba(color, 0.92);
      ctx.lineWidth = this.flash > 0 ? 2 : 1;
      Util.roundedRectPath(ctx, x + 0.5, y + 0.5, this.w - 1, this.h - 1, radius);
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;

      ctx.fillStyle = Util.hexToRgba(color, 0.72);
      ctx.fillRect(x + 5, y + 4.5, this.w - 10, 1);

      if (this.unbreakable) {
        ctx.save();
        ctx.beginPath();
        Util.roundedRectPath(ctx, x + 1, y + 1, this.w - 2, this.h - 2, radius);
        ctx.clip();
        ctx.strokeStyle = Util.hexToRgba(color, 0.2);
        ctx.lineWidth = 1;
        for (let offset = -this.h; offset < this.w; offset += 9) {
          ctx.beginPath();
          ctx.moveTo(x + offset, y + this.h);
          ctx.lineTo(x + offset + this.h, y);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (this.type.explosive) {
        ctx.fillStyle = Util.hexToRgba(color, 0.85);
        for (let i = 0; i < 3; i += 1) {
          ctx.save();
          ctx.translate(x + 7 + i * 5, y + this.h * 0.5);
          ctx.rotate(Math.PI * 0.25);
          ctx.fillRect(-1, -3, 2, 6);
          ctx.restore();
        }
      }

      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = this.unbreakable ? Util.hexToRgba(color, 0.65) : Util.hexToRgba(color, 0.95);
      ctx.font = '700 8px "Share Tech Mono", monospace';
      ctx.fillText(this.type.label, x + (this.type.explosive ? 22 : 7), y + this.h * 0.5);

      if (!this.unbreakable && this.maxHp > 1) {
        const pips = Math.max(1, this.hp);
        for (let i = 0; i < this.maxHp; i += 1) {
          ctx.fillStyle = i < pips
            ? Util.hexToRgba(color, 0.9)
            : "rgba(82, 107, 146, 0.3)";
          ctx.fillRect(x + this.w - 8 - i * 4, y + this.h - 5, 2, 2);
        }
      }

      if (this.hp < this.maxHp && !this.unbreakable) {
        ctx.strokeStyle = "rgba(2, 5, 14, 0.65)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + this.w * 0.28, y + 3);
        ctx.lineTo(x + this.w * 0.4, y + this.h * 0.5);
        ctx.lineTo(x + this.w * 0.34, y + this.h - 3);
        ctx.moveTo(x + this.w * 0.68, y + this.h - 2);
        ctx.lineTo(x + this.w * 0.62, y + this.h * 0.55);
        ctx.stroke();
      }

      if (this.flash > 0) {
        ctx.globalAlpha = Math.min(0.55, this.flash * 4.5);
        ctx.fillStyle = "#ffffff";
        Util.roundedRectPath(ctx, x + 1, y + 1, this.w - 2, this.h - 2, radius);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  class Paddle {
    constructor(game) {
      this.game = game;
      this.baseWidth = 128;
      this.w = this.baseWidth;
      this.targetWidth = this.baseWidth;
      this.h = 14;
      this.x = (ARENA.width - this.w) * 0.5;
      this.y = ARENA.height - 70;
      this.speed = 720;
      this.vx = 0;
      this.glow = 0;
      this.time = 0;
    }

    reset() {
      this.w = this.baseWidth;
      this.targetWidth = this.baseWidth;
      this.x = (ARENA.width - this.w) * 0.5;
      this.y = ARENA.height - 70;
      this.vx = 0;
      this.glow = 0;
    }

    setWidth(width) {
      this.targetWidth = width;
    }

    update(dt, input) {
      this.time += dt;
      const previousX = this.x;

      if (input.pointerActive && input.pointerX !== null) {
        const targetX = Util.clamp(
          input.pointerX - this.w * 0.5,
          ARENA.left + 6,
          ARENA.right - this.w - 6
        );
        const maxStep = 2400 * dt;
        this.x += Util.clamp(targetX - this.x, -maxStep, maxStep);
      } else {
        const direction = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        if (direction !== 0) {
          this.x += direction * this.speed * dt;
        }
      }

      this.x = Util.clamp(this.x, ARENA.left + 6, ARENA.right - this.w - 6);
      const center = this.x + this.w * 0.5;
      const widthDelta = this.targetWidth - this.w;
      if (Math.abs(widthDelta) > 0.05) {
        this.w = Util.damp(this.w, this.targetWidth, 15, dt);
        this.x = Util.clamp(center - this.w * 0.5, ARENA.left + 6, ARENA.right - this.w - 6);
      }

      this.x = Util.clamp(this.x, ARENA.left + 6, ARENA.right - this.w - 6);
      this.vx = dt > 0 ? (this.x - previousX) / dt : 0;
      this.glow = Math.max(0, this.glow - dt * 4);
    }

    getRect() {
      return {
        x: this.x,
        y: this.y,
        w: this.w,
        h: this.h
      };
    }

    draw(ctx, laserActive) {
      const x = this.x;
      const y = this.y;
      const pulse = 0.5 + Math.sin(this.time * 4) * 0.2;

      ctx.save();
      ctx.shadowColor = laserActive ? "#ff456b" : "#27e7ff";
      ctx.shadowBlur = 14 + pulse * 8;

      const gradient = ctx.createLinearGradient(x, y, x, y + this.h);
      gradient.addColorStop(0, laserActive ? "#ff8ba5" : "#8df8ff");
      gradient.addColorStop(0.22, laserActive ? "#ff456b" : "#27e7ff");
      gradient.addColorStop(0.55, laserActive ? "#6d203f" : "#0b5d86");
      gradient.addColorStop(1, "#061a31");

      ctx.fillStyle = gradient;
      Util.roundedRectPath(ctx, x, y, this.w, this.h, 5);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = laserActive ? "rgba(255, 140, 165, 0.9)" : "rgba(141, 248, 255, 0.9)";
      ctx.lineWidth = 1;
      Util.roundedRectPath(ctx, x + 0.5, y + 0.5, this.w - 1, this.h - 1, 5);
      ctx.stroke();

      ctx.fillStyle = "rgba(255, 255, 255, 0.38)";
      ctx.fillRect(x + 9, y + 3, this.w - 18, 1);

      const center = x + this.w * 0.5;
      ctx.fillStyle = laserActive ? "#ffd0d9" : "#d9fdff";
      ctx.fillRect(center - 11, y + 6, 22, 2);
      ctx.fillStyle = "rgba(3, 15, 30, 0.8)";
      ctx.fillRect(center - 3, y + 4, 6, 7);
      ctx.fillStyle = laserActive ? "#ff456b" : "#27e7ff";
      ctx.fillRect(center - 1, y + 5, 2, 4);

      ctx.fillStyle = laserActive ? "rgba(255, 69, 107, 0.65)" : "rgba(39, 231, 255, 0.6)";
      ctx.beginPath();
      ctx.moveTo(x + 3, y + this.h * 0.5);
      ctx.lineTo(x - 9, y + this.h + 5);
      ctx.lineTo(x + 9, y + this.h + 1);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + this.w - 3, y + this.h * 0.5);
      ctx.lineTo(x + this.w + 9, y + this.h + 5);
      ctx.lineTo(x + this.w - 9, y + this.h + 1);
      ctx.closePath();
      ctx.fill();

      if (laserActive) {
        ctx.fillStyle = "#ff456b";
        ctx.shadowColor = "#ff456b";
        ctx.shadowBlur = 8;
        ctx.fillRect(x + 9, y - 5, 4, 7);
        ctx.fillRect(x + this.w - 13, y - 5, 4, 7);
        ctx.fillStyle = "#ffd8df";
        ctx.fillRect(x + 10, y - 7, 2, 2);
        ctx.fillRect(x + this.w - 12, y - 7, 2, 2);
      }

      ctx.restore();
    }
  }

  class Ball {
    constructor(x, y, speed) {
      this.x = x;
      this.y = y;
      this.startX = x;
      this.startY = y;
      this.r = 7.5;
      this.speed = speed;
      this.baseSpeed = speed;
      this.vx = 0;
      this.vy = 0;
      this.stuck = true;
      this.alive = true;
      this.trail = [];
      this.time = 0;
      this.spin = 0;
    }

    launch(angle) {
      this.stuck = false;
      this.vx = Math.sin(angle) * this.speed;
      this.vy = -Math.cos(angle) * this.speed;
      this.trail.length = 0;
    }

    setSpeed(speed) {
      const magnitude = Math.hypot(this.vx, this.vy) || 1;
      const scale = speed / magnitude;
      this.speed = speed;
      this.baseSpeed = speed;
      if (!this.stuck) {
        this.vx *= scale;
        this.vy *= scale;
      }
    }

    updateTrail(dt) {
      this.time += dt;
      for (let i = this.trail.length - 1; i >= 0; i -= 1) {
        this.trail[i].life -= dt;
        if (this.trail[i].life <= 0) this.trail.splice(i, 1);
      }

      this.trail.push({
        x: this.x,
        y: this.y,
        life: 0.24,
        maxLife: 0.24
      });

      if (this.trail.length > 12) this.trail.shift();
    }

    draw(ctx) {
      for (const point of this.trail) {
        const alpha = Math.max(0, point.life / point.maxLife);
        ctx.globalAlpha = alpha * 0.24;
        ctx.fillStyle = "#27e7ff";
        ctx.beginPath();
        ctx.arc(point.x, point.y, this.r * alpha, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      ctx.save();
      ctx.shadowColor = "#27e7ff";
      ctx.shadowBlur = 18;

      const gradient = ctx.createRadialGradient(
        this.x - 2,
        this.y - 2,
        1,
        this.x,
        this.y,
        this.r + 2
      );
      gradient.addColorStop(0, "#ffffff");
      gradient.addColorStop(0.28, "#bffcff");
      gradient.addColorStop(0.65, "#27e7ff");
      gradient.addColorStop(1, "#0a5faf");

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(185, 251, 255, 0.78)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r + 2.5, this.time * 3, this.time * 3 + Math.PI * 1.3);
      ctx.stroke();

      ctx.fillStyle = "rgba(1, 12, 28, 0.8)";
      ctx.fillRect(this.x - 1, this.y - 1, 2.5, 2.5);
      ctx.restore();
    }
  }

  class LaserBullet {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.w = 3;
      this.h = 16;
      this.vy = -760;
      this.alive = true;
      this.time = 0;
    }

    update(dt) {
      this.time += dt;
      this.y += this.vy * dt;
      if (this.y + this.h < ARENA.top) this.alive = false;
    }

    getRect() {
      return {
        x: this.x - this.w * 0.5,
        y: this.y,
        w: this.w,
        h: this.h
      };
    }

    draw(ctx) {
      ctx.save();
      ctx.shadowColor = "#ff456b";
      ctx.shadowBlur = 12;
      ctx.fillStyle = "rgba(255, 69, 107, 0.35)";
      ctx.fillRect(this.x - 4, this.y, 8, this.h + 6);
      ctx.fillStyle = "#ffd5de";
      ctx.fillRect(this.x - 1, this.y, 2, this.h);
      ctx.fillStyle = "#ff456b";
      ctx.fillRect(this.x - 1.5, this.y + 4, 3, this.h - 4);
      ctx.restore();
    }
  }

  class Boss {
    constructor(config) {
      this.name = config.name || "OMNICORP // MAINFRAME";
      this.w = 440;
      this.h = 190;
      this.x = (ARENA.width - this.w) * 0.5;
      this.baseY = 95;
      this.y = this.baseY;
      this.maxHp = config.hp || 130;
      this.hp = this.maxHp;
      this.speed = config.speed || 84;
      this.dir = 1;
      this.phase = 1;
      this.flash = 0;
      this.dead = false;
      this.visible = true;
      this.time = 0;
      this.name = config.name;
      this.seed = Math.random() * 20;
    }

    update(dt) {
      if (this.dead) return;
      this.time += dt;
      this.flash = Math.max(0, this.flash - dt);

      const speedScale = 1 + (this.phase - 1) * 0.28;
      this.x += this.dir * this.speed * speedScale * dt;

      const minX = ARENA.left + 28;
      const maxX = ARENA.right - this.w - 28;
      if (this.x < minX) {
        this.x = minX;
        this.dir = 1;
      } else if (this.x > maxX) {
        this.x = maxX;
        this.dir = -1;
      }

      this.y = this.baseY + Math.sin(this.time * 1.35 + this.seed) * 7;
    }

    hit(damage) {
      if (this.dead) {
        return { dead: true, phaseChanged: false, phase: this.phase, damage: 0 };
      }

      const oldPhase = this.phase;
      this.hp = Math.max(0, this.hp - damage);
      this.flash = 0.16;
      const ratio = this.hp / this.maxHp;
      this.phase = ratio > 0.66 ? 1 : ratio > 0.33 ? 2 : 3;

      if (this.hp <= 0) {
        this.dead = true;
      }

      return {
        dead: this.dead,
        phaseChanged: this.phase > oldPhase,
        phase: this.phase,
        damage
      };
    }

    getRect() {
      return {
        x: this.x,
        y: this.y,
        w: this.w,
        h: this.h
      };
    }

    getDamageRatio() {
      return this.hp / this.maxHp;
    }

    draw(ctx) {
      if (!this.visible) return;

      const x = this.x;
      const y = this.y;
      const ratio = this.hp / this.maxHp;
      const phaseColor = this.phase === 3 ? "#ff3d9f" : this.phase === 2 ? "#ff456b" : "#ff7358";
      const pulse = 0.5 + Math.sin(this.time * 4.5) * 0.5;

      ctx.save();
      ctx.translate(x, y);
      ctx.shadowColor = phaseColor;
      ctx.shadowBlur = 22 + pulse * 16;

      const shell = ctx.createLinearGradient(0, 0, this.w, this.h);
      shell.addColorStop(0, "rgba(38, 10, 35, 0.96)");
      shell.addColorStop(0.45, "rgba(10, 10, 31, 0.98)");
      shell.addColorStop(1, "rgba(29, 12, 47, 0.98)");

      ctx.fillStyle = shell;
      ctx.strokeStyle = Util.hexToRgba(phaseColor, 0.8);
      ctx.lineWidth = 1.4;
      Util.roundedRectPath(ctx, 0.5, 0.5, this.w - 1, this.h - 1, 7);
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;

      ctx.save();
      Util.roundedRectPath(ctx, 1, 1, this.w - 2, this.h - 2, 7);
      ctx.clip();

      ctx.fillStyle = "rgba(255, 69, 107, 0.08)";
      ctx.fillRect(0, 0, this.w, 29);
      ctx.strokeStyle = Util.hexToRgba(phaseColor, 0.35);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 29.5);
      ctx.lineTo(this.w, 29.5);
      ctx.stroke();

      const dots = ["#ff456b", "#ffe45e", "#48f5a4"];
      dots.forEach((color, index) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(15 + index * 11, 14.5, 2.7, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = "rgba(3, 8, 22, 0.7)";
      Util.roundedRectPath(ctx, 54, 7, 245, 15, 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 119, 147, 0.2)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = "rgba(255, 176, 190, 0.7)";
      ctx.font = '8px "Share Tech Mono", monospace';
      ctx.textAlign = "left";
      ctx.fillText("https://omnicorp.net/mainframe", 62, 16.5);

      ctx.fillStyle = phaseColor;
      ctx.font = '700 8px "Share Tech Mono", monospace';
      ctx.textAlign = "right";
      ctx.fillText("LIVE", this.w - 17, 16.5);

      ctx.save();
      ctx.translate(0, 30);
      const gridGradient = ctx.createLinearGradient(0, 0, this.w, this.h);
      gridGradient.addColorStop(0, "rgba(255, 69, 107, 0.045)");
      gridGradient.addColorStop(1, "rgba(157, 92, 255, 0.07)");
      ctx.fillStyle = gridGradient;
      ctx.fillRect(0, 0, this.w, this.h - 30);

      ctx.strokeStyle = "rgba(255, 91, 130, 0.08)";
      for (let gx = 0; gx < this.w; gx += 22) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, this.h);
        ctx.stroke();
      }
      for (let gy = 0; gy < this.h; gy += 22) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(this.w, gy);
        ctx.stroke();
      }

      ctx.fillStyle = Util.hexToRgba(phaseColor, 0.9);
      ctx.font = '900 31px "Orbitron", sans-serif';
      ctx.textAlign = "left";
      ctx.fillText("OMNI", 22, 63);
      ctx.fillStyle = "rgba(255, 215, 224, 0.38)";
      ctx.font = '700 13px "Orbitron", sans-serif';
      ctx.fillText("CORP // MAINFRAME", 24, 82);

      ctx.fillStyle = "rgba(255, 119, 147, 0.3)";
      for (let i = 0; i < 4; i += 1) {
        ctx.fillRect(24, 99 + i * 10, 70 - i * 9, 3);
      }

      const coreX = this.w - 112;
      const coreY = 82;
      ctx.save();
      ctx.translate(coreX, coreY);
      ctx.rotate(this.time * 0.45);
      ctx.strokeStyle = Util.hexToRgba(phaseColor, 0.38);
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, 58, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.rotate(-this.time * 0.8);
      ctx.strokeStyle = Util.hexToRgba(phaseColor, 0.74);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 45, 0.2, Math.PI * 1.45);
      ctx.stroke();
      ctx.restore();

      ctx.shadowColor = phaseColor;
      ctx.shadowBlur = 24 + pulse * 18;
      const coreGradient = ctx.createRadialGradient(coreX - 10, coreY - 10, 3, coreX, coreY, 41);
      coreGradient.addColorStop(0, "#fff2f5");
      coreGradient.addColorStop(0.25, phaseColor);
      coreGradient.addColorStop(0.65, "rgba(119, 18, 72, 0.8)");
      coreGradient.addColorStop(1, "rgba(10, 5, 24, 0.3)");
      ctx.fillStyle = coreGradient;
      ctx.beginPath();
      ctx.arc(coreX, coreY, 39, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255, 220, 228, 0.65)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(coreX, coreY, 33, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "#0b061a";
      ctx.font = '900 11px "Orbitron", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("CORE", coreX, coreY + 4);

      const barX = 22;
      const barY = this.h - 44;
      const barW = this.w - 44;
      ctx.fillStyle = "rgba(255, 69, 107, 0.13)";
      ctx.fillRect(barX, barY, barW, 5);
      const hpGradient = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      hpGradient.addColorStop(0, "#ff456b");
      hpGradient.addColorStop(0.7, "#ff9f43");
      hpGradient.addColorStop(1, "#ffe45e");
      ctx.fillStyle = hpGradient;
      ctx.fillRect(barX, barY, barW * ratio, 5);

      ctx.fillStyle = "rgba(255, 193, 205, 0.58)";
      ctx.font = '8px "Share Tech Mono", monospace';
      ctx.textAlign = "left";
      ctx.fillText(`INTEGRITY ${Math.ceil(ratio * 100)}%`, barX, barY - 7);
      ctx.textAlign = "right";
      ctx.fillText(`PHASE 0${this.phase}`, barX + barW, barY - 7);

      ctx.fillStyle = Util.hexToRgba(phaseColor, 0.2);
      for (let i = 0; i < 9; i += 1) {
        const gx = 20 + ((i * 61 + this.time * 27) % (this.w - 50));
        const gy = 45 + ((i * 29) % 80);
        ctx.fillRect(gx, gy, 18 + (i % 3) * 9, 2);
      }

      if (this.flash > 0) {
        ctx.globalAlpha = Math.min(0.62, this.flash * 4.2);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, this.w, this.h);
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = Util.hexToRgba(phaseColor, 0.7);
      ctx.fillRect(0, 30, 3, 20);
      ctx.fillRect(this.w - 3, this.h - 34, 3, 20);

      ctx.restore();
      ctx.restore();
    }
  }

  WB.ARENA = ARENA;
  WB.Brick = Brick;
  WB.Paddle = Paddle;
  WB.Ball = Ball;
  WB.LaserBullet = LaserBullet;
  WB.Boss = Boss;
})();
