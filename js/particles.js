(function () {
  "use strict";

  const WB = (window.WB = window.WB || {});
  const { Util } = WB;

  const CODE_GLYPHS = ["</>", "{ }", "01", ";", "404", "#", "null", "=>", "[]", "&&", "||", "0x"];

  class ParticleSystem {
    constructor() {
      this.particles = [];
      this.rings = [];
      this.texts = [];
      this.maxParticles = 480;
    }

    clear() {
      this.particles.length = 0;
      this.rings.length = 0;
      this.texts.length = 0;
    }

    burst(x, y, color, options) {
      const opts = options || {};
      const count = opts.count || 20;
      const speed = opts.speed || 170;
      const glyphChance = opts.glyphs === false ? 0 : 0.48;

      for (let i = 0; i < count; i += 1) {
        if (this.particles.length >= this.maxParticles) break;
        const angle = Util.rand(0, Math.PI * 2);
        const velocity = Util.rand(speed * 0.25, speed);
        const isGlyph = Math.random() < glyphChance;
        this.particles.push({
          x: x + Util.rand(-4, 4),
          y: y + Util.rand(-4, 4),
          vx: Math.cos(angle) * velocity,
          vy: Math.sin(angle) * velocity - Util.rand(10, 70),
          gravity: Util.rand(80, 220),
          drag: Util.rand(0.9, 0.98),
          life: Util.rand(0.35, opts.life || 0.9),
          maxLife: 1,
          size: isGlyph ? Util.rand(7, 12) : Util.rand(2, 6),
          color,
          rotation: Util.rand(0, Math.PI * 2),
          spin: Util.rand(-7, 7),
          glyph: isGlyph ? Util.pick(CODE_GLYPHS) : "",
          square: !isGlyph && Math.random() < 0.55
        });
        const particle = this.particles[this.particles.length - 1];
        particle.maxLife = particle.life;
      }
    }

    spark(x, y, color, count, directionX, directionY) {
      const amount = count || 5;
      for (let i = 0; i < amount; i += 1) {
        if (this.particles.length >= this.maxParticles) break;
        const baseX = directionX || 0;
        const baseY = directionY || 0;
        const angle = Math.atan2(baseY, baseX) + Util.rand(-1.2, 1.2);
        const speed = Util.rand(60, 180);
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          gravity: 140,
          drag: 0.94,
          life: Util.rand(0.16, 0.36),
          maxLife: 0.36,
          size: Util.rand(1.5, 3.4),
          color,
          rotation: 0,
          spin: 0,
          glyph: "",
          square: true
        });
      }
    }

    ring(x, y, color, radius, options) {
      const opts = options || {};
      this.rings.push({
        x,
        y,
        color,
        radius: opts.startRadius || 4,
        targetRadius: radius || 80,
        life: opts.life || 0.48,
        maxLife: opts.life || 0.48,
        width: opts.width || 2
      });
    }

    floatText(x, y, text, color, options) {
      const opts = options || {};
      this.texts.push({
        x,
        y,
        text,
        color,
        life: opts.life || 1,
        maxLife: opts.life || 1,
        vy: opts.vy || -44,
        size: opts.size || 12
      });
    }

    update(dt) {
      for (let i = this.particles.length - 1; i >= 0; i -= 1) {
        const particle = this.particles[i];
        particle.life -= dt;
        if (particle.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        particle.vy += particle.gravity * dt;
        particle.vx *= Math.pow(particle.drag, dt * 60);
        particle.vy *= Math.pow(particle.drag, dt * 60);
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        particle.rotation += particle.spin * dt;
      }

      for (let i = this.rings.length - 1; i >= 0; i -= 1) {
        const ring = this.rings[i];
        ring.life -= dt;
        if (ring.life <= 0) {
          this.rings.splice(i, 1);
          continue;
        }
        const progress = 1 - ring.life / ring.maxLife;
        ring.radius = Util.lerp(4, ring.targetRadius, Util.easeOutCubic(progress));
      }

      for (let i = this.texts.length - 1; i >= 0; i -= 1) {
        const text = this.texts[i];
        text.life -= dt;
        if (text.life <= 0) {
          this.texts.splice(i, 1);
          continue;
        }
        text.y += text.vy * dt;
        text.vy *= Math.pow(0.96, dt * 60);
      }
    }

    draw(ctx) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      for (const ring of this.rings) {
        const alpha = Math.max(0, ring.life / ring.maxLife);
        ctx.globalAlpha = alpha * 0.55;
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = ring.width;
        ctx.shadowColor = ring.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, Math.max(1, ring.radius), 0, Math.PI * 2);
        ctx.stroke();
      }

      for (const particle of this.particles) {
        const alpha = Math.max(0, particle.life / particle.maxLife);
        ctx.globalAlpha = Math.min(1, alpha * 1.4);
        ctx.fillStyle = particle.color;
        ctx.strokeStyle = particle.color;

        if (particle.glyph) {
          ctx.save();
          ctx.translate(particle.x, particle.y);
          ctx.rotate(particle.rotation);
          ctx.font = `${Math.max(7, particle.size)}px "Share Tech Mono", monospace`;
          ctx.fillText(particle.glyph, -particle.size, 0);
          ctx.restore();
        } else if (particle.square) {
          ctx.save();
          ctx.translate(particle.x, particle.y);
          ctx.rotate(particle.rotation);
          ctx.fillRect(-particle.size * 0.5, -particle.size * 0.5, particle.size, particle.size);
          ctx.restore();
        } else {
          ctx.shadowColor = particle.color;
          ctx.shadowBlur = 5;
          ctx.beginPath();
          ctx.arc(particle.x, particle.y, particle.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.globalCompositeOperation = "source-over";
      ctx.shadowBlur = 0;
      for (const text of this.texts) {
        const alpha = Math.max(0, text.life / text.maxLife);
        ctx.globalAlpha = Math.min(1, alpha * 1.7);
        ctx.fillStyle = text.color;
        ctx.font = `700 ${text.size}px "Rajdhani", sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText(text.text, text.x, text.y);
      }

      ctx.restore();
      ctx.globalAlpha = 1;
    }
  }

  WB.ParticleSystem = ParticleSystem;
})();
