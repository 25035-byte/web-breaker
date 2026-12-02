(function () {
  "use strict";

  const WB = (window.WB = window.WB || {});
  const { Util } = WB;

  const POWERUPS = {
    expand: {
      key: "expand",
      name: "WIDE LOAD",
      tag: "WIDE",
      color: "#48f5a4",
      duration: 14,
      weight: 27,
      description: "Paddle expanded"
    },
    multiball: {
      key: "multiball",
      name: "THREAD SPAWNER",
      tag: "3X",
      color: "#9d5cff",
      duration: 0,
      weight: 20,
      description: "Multi-core launched"
    },
    slow: {
      key: "slow",
      name: "TIME DILATION",
      tag: "SLOW",
      color: "#368cff",
      duration: 9,
      weight: 18,
      description: "Time slowed"
    },
    laser: {
      key: "laser",
      name: "LASER ARRAY",
      tag: "LASER",
      color: "#ff456b",
      duration: 12,
      weight: 23,
      description: "Lasers armed"
    },
    life: {
      key: "life",
      name: "EXTRA CORE",
      tag: "+1",
      color: "#ffe45e",
      duration: 0,
      weight: 12,
      description: "Extra life acquired"
    }
  };

  const DROP_TABLE = Object.values(POWERUPS).map((powerup) => ({
    value: powerup.key,
    weight: powerup.weight
  }));

  function randomPowerupType() {
    return Util.weightedPick(DROP_TABLE);
  }

  class PowerUp {
    constructor(type, x, y) {
      this.type = POWERUPS[type] ? type : "expand";
      this.def = POWERUPS[this.type];
      this.w = 46;
      this.h = 21;
      this.baseX = x;
      this.x = x;
      this.y = y - this.h * 0.5;
      this.vy = 112;
      this.time = Util.rand(0, 10);
      this.alive = true;
      this.collected = false;
    }

    update(dt) {
      this.time += dt;
      this.y += this.vy * dt;
      this.x = this.baseX + Math.sin(this.time * 3.2) * 5;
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
      const rect = this.getRect();
      const pulse = 0.78 + Math.sin(this.time * 5) * 0.14;

      ctx.save();
      ctx.translate(this.x, this.y + this.h * 0.5);
      ctx.shadowColor = this.def.color;
      ctx.shadowBlur = 16;
      ctx.globalAlpha = pulse;

      ctx.fillStyle = Util.hexToRgba(this.def.color, 0.14);
      ctx.strokeStyle = this.def.color;
      ctx.lineWidth = 1.2;
      Util.roundedRectPath(ctx, -this.w * 0.5, -this.h * 0.5, this.w, this.h, this.h * 0.5);
      ctx.fill();
      ctx.stroke();

      ctx.globalAlpha = 1;
      ctx.fillStyle = this.def.color;
      ctx.fillRect(-this.w * 0.5 + 5, -1.5, 2, 3);
      ctx.fillRect(this.w * 0.5 - 7, -1.5, 2, 3);

      ctx.shadowBlur = 0;
      ctx.fillStyle = this.def.color;
      ctx.font = '700 8px "Share Tech Mono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(this.def.tag, 0, 0.5);
      ctx.restore();
    }
  }

  WB.POWERUPS = POWERUPS;
  WB.randomPowerupType = randomPowerupType;
  WB.PowerUp = PowerUp;
})();
