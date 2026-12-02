(function () {
  "use strict";

  const WB = (window.WB = window.WB || {});

  const Util = {
    clamp(value, min, max) {
      return Math.max(min, Math.min(max, value));
    },

    lerp(a, b, t) {
      return a + (b - a) * t;
    },

    damp(a, b, lambda, dt) {
      return Util.lerp(a, b, 1 - Math.exp(-lambda * dt));
    },

    rand(min, max) {
      return min + Math.random() * (max - min);
    },

    randInt(min, max) {
      return Math.floor(Util.rand(min, max + 1));
    },

    pick(list) {
      return list[Math.floor(Math.random() * list.length)];
    },

    weightedPick(entries) {
      const total = entries.reduce((sum, entry) => sum + entry.weight, 0);
      let roll = Math.random() * total;
      for (const entry of entries) {
        roll -= entry.weight;
        if (roll <= 0) return entry.value;
      }
      return entries[entries.length - 1].value;
    },

    pad(value, size) {
      return String(Math.max(0, Math.floor(value))).padStart(size, "0");
    },

    formatScore(value) {
      return Util.pad(value, 6);
    },

    formatTime(seconds) {
      const mins = Math.floor(seconds / 60);
      const secs = Math.floor(seconds % 60);
      return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    },

    circleRect(circle, rect) {
      const nearestX = Util.clamp(circle.x, rect.x, rect.x + rect.w);
      const nearestY = Util.clamp(circle.y, rect.y, rect.y + rect.h);
      let dx = circle.x - nearestX;
      let dy = circle.y - nearestY;
      const distanceSq = dx * dx + dy * dy;

      if (distanceSq > circle.r * circle.r) return null;

      if (distanceSq < 0.000001) {
        const left = Math.abs(circle.x - rect.x);
        const right = Math.abs(rect.x + rect.w - circle.x);
        const top = Math.abs(circle.y - rect.y);
        const bottom = Math.abs(rect.y + rect.h - circle.y);
        const nearest = Math.min(left, right, top, bottom);

        if (nearest === left) return { nx: -1, ny: 0, penetration: circle.r + left };
        if (nearest === right) return { nx: 1, ny: 0, penetration: circle.r + right };
        if (nearest === top) return { nx: 0, ny: -1, penetration: circle.r + top };
        return { nx: 0, ny: 1, penetration: circle.r + bottom };
      }

      const distance = Math.sqrt(distanceSq);
      dx /= distance;
      dy /= distance;

      return {
        nx: dx,
        ny: dy,
        penetration: circle.r - distance
      };
    },

    rectsOverlap(a, b) {
      return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    },

    roundedRectPath(ctx, x, y, w, h, radius) {
      const r = Math.min(radius, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    },

    hexToRgba(hex, alpha) {
      const safe = hex.replace("#", "");
      const value = safe.length === 3
        ? safe.split("").map((char) => char + char).join("")
        : safe;
      const number = parseInt(value, 16);
      const r = (number >> 16) & 255;
      const g = (number >> 8) & 255;
      const b = number & 255;
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    },

    easeOutCubic(t) {
      return 1 - Math.pow(1 - t, 3);
    },

    easeInOutSine(t) {
      return -(Math.cos(Math.PI * t) - 1) / 2;
    },

    isTouchDevice() {
      return window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
    },

    debounce(fn, wait) {
      let timer = 0;
      return function debounced(...args) {
        window.clearTimeout(timer);
        timer = window.setTimeout(() => fn.apply(this, args), wait);
      };
    }
  };

  WB.Util = Util;
})();
