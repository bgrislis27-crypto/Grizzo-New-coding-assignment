// Draws planet and star textures on a canvas so the project does not
// need separate image files. The patterns are simple on purpose.

const Textures = (function () {
  const cache = {};

  // Same texture every reload, which keeps screenshots and tests stable.
  function makeRandom(seed) {
    let value = seed >>> 0;
    return function () {
      value = (value + 0x6d2b79f5) | 0;
      let t = Math.imul(value ^ (value >>> 15), 1 | value);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function canvas(width, height, draw) {
    const element = document.createElement("canvas");
    element.width = width;
    element.height = height;
    draw(element.getContext("2d"), width, height);
    return element.toDataURL("image/jpeg", 0.86);
  }

  function pngCanvas(width, height, draw) {
    const element = document.createElement("canvas");
    element.width = width;
    element.height = height;
    draw(element.getContext("2d"), width, height);
    return element.toDataURL("image/png");
  }

  function fill(ctx, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
  }

  function speckles(ctx, w, h, rand, count, color, maxRadius, minAlpha, maxAlpha) {
    for (let i = 0; i < count; i += 1) {
      ctx.globalAlpha = minAlpha + rand() * (maxAlpha - minAlpha);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(rand() * w, rand() * h, rand() * maxRadius + 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function shadePoles(ctx, w, h, amount) {
    const fade = ctx.createLinearGradient(0, 0, 0, h);
    fade.addColorStop(0, "rgba(0, 0, 0, " + amount + ")");
    fade.addColorStop(0.22, "rgba(0, 0, 0, 0)");
    fade.addColorStop(0.78, "rgba(0, 0, 0, 0)");
    fade.addColorStop(1, "rgba(0, 0, 0, " + amount + ")");
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, w, h);
  }

  function blob(ctx, x, y, rx, ry, rotation, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function bands(ctx, w, h, colors) {
    colors.forEach(function (band, index) {
      ctx.fillStyle = band;
      ctx.fillRect(0, (h / colors.length) * index, w, h / colors.length + 1);
    });
  }

  const painters = {
    sun: function (ctx, w, h) {
      const glow = ctx.createLinearGradient(0, 0, w, h);
      glow.addColorStop(0, "#fff4c2");
      glow.addColorStop(0.45, "#ffb423");
      glow.addColorStop(1, "#ff6a1a");
      fill(ctx, w, h, glow);
      const rand = makeRandom(7);
      speckles(ctx, w, h, rand, 700, "#ffe08a", 7, 0.15, 0.45);
      speckles(ctx, w, h, rand, 40, "#c45a12", 16, 0.35, 0.7);
    },

    mercury: function (ctx, w, h) {
      fill(ctx, w, h, "#a7a093");
      const rand = makeRandom(3);
      speckles(ctx, w, h, rand, 500, "#8d8678", 10, 0.35, 0.8);
      speckles(ctx, w, h, rand, 80, "#d9d3c6", 7, 0.25, 0.55);
      shadePoles(ctx, w, h, 0.35);
    },

    venus: function (ctx, w, h) {
      const wash = ctx.createLinearGradient(0, 0, 0, h);
      wash.addColorStop(0, "#f3e2b0");
      wash.addColorStop(0.5, "#e2c27a");
      wash.addColorStop(1, "#c9a15a");
      fill(ctx, w, h, wash);
      const rand = makeRandom(11);
      for (let i = 0; i < 28; i += 1) {
        ctx.globalAlpha = 0.18;
        ctx.fillStyle = i % 2 ? "#fff6dd" : "#c8964a";
        ctx.beginPath();
        ctx.ellipse(rand() * w, rand() * h, 80 + rand() * 160, 10 + rand() * 18, rand(), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },

    earth: function (ctx, w, h) {
      fill(ctx, w, h, "#1d5aa6");
      blob(ctx, w * 0.2, h * 0.38, w * 0.055, h * 0.16, 0.4, "#3e8f4a");
      blob(ctx, w * 0.24, h * 0.62, w * 0.04, h * 0.12, -0.2, "#2f7a3a");
      blob(ctx, w * 0.52, h * 0.42, w * 0.05, h * 0.2, 0.1, "#4c9a45");
      blob(ctx, w * 0.56, h * 0.28, w * 0.06, h * 0.06, 0, "#3f8d40");
      blob(ctx, w * 0.7, h * 0.34, w * 0.14, h * 0.1, -0.2, "#4e9a48");
      blob(ctx, w * 0.82, h * 0.68, w * 0.04, h * 0.05, 0, "#3d8640");
      shadePoles(ctx, w, h, 0.15);
      ctx.fillStyle = "rgba(245, 250, 255, 0.92)";
      ctx.fillRect(0, 0, w, h * 0.07);
      ctx.fillRect(0, h * 0.93, w, h * 0.07);
    },

    mars: function (ctx, w, h) {
      fill(ctx, w, h, "#c15b32");
      const rand = makeRandom(19);
      speckles(ctx, w, h, rand, 240, "#8d3a22", 18, 0.25, 0.55);
      speckles(ctx, w, h, rand, 80, "#e28a55", 12, 0.2, 0.45);
      ctx.fillStyle = "#f4f7fb";
      ctx.fillRect(0, 0, w, h * 0.06);
      ctx.fillRect(0, h * 0.94, w, h * 0.06);
      shadePoles(ctx, w, h, 0.12);
    },

    jupiter: function (ctx, w, h) {
      bands(ctx, w, h, [
        "#c9a27a", "#efe0c4", "#b8885c", "#e7d3ae", "#a86b45",
        "#f0e2c8", "#c47a52", "#e6d2ad", "#8d5a3c", "#d8c09a",
        "#e7d7b8", "#b88762"
      ]);
      blob(ctx, w * 0.62, h * 0.62, w * 0.07, h * 0.07, 0, "#c4493a");
      blob(ctx, w * 0.64, h * 0.6, w * 0.035, h * 0.03, 0, "#e07a62");
    },

    saturn: function (ctx, w, h) {
      bands(ctx, w, h, [
        "#e7d7b0", "#f3e6c8", "#d9c495", "#f7edd4", "#c9ae78",
        "#efe3c4", "#e6d3a6", "#f8f1dc", "#dcc79a", "#f3e7cc"
      ]);
    },

    uranus: function (ctx, w, h) {
      const wash = ctx.createLinearGradient(0, 0, 0, h);
      wash.addColorStop(0, "#d7fffb");
      wash.addColorStop(0.5, "#73d0d4");
      wash.addColorStop(1, "#4ea8b8");
      fill(ctx, w, h, wash);
      bands(ctx, w, h, [
        "rgba(255,255,255,0.18)", "rgba(255,255,255,0)", "rgba(0,80,90,0.13)",
        "rgba(255,255,255,0)", "rgba(255,255,255,0.12)", "rgba(0,70,80,0.12)"
      ]);
    },

    neptune: function (ctx, w, h) {
      fill(ctx, w, h, "#2f4fd0");
      const rand = makeRandom(23);
      speckles(ctx, w, h, rand, 30, "#8eb6ff", 28, 0.2, 0.4);
      blob(ctx, w * 0.4, h * 0.38, w * 0.05, h * 0.04, 0, "#d7e6ff");
      shadePoles(ctx, w, h, 0.25);
    }
  };

  function forBody(id) {
    if (!cache[id]) {
      cache[id] = canvas(1024, 512, painters[id] || painters.mercury);
    }
    return cache[id];
  }

  function clouds() {
    if (!cache.clouds) {
      cache.clouds = pngCanvas(1024, 512, function (ctx, w, h) {
        const rand = makeRandom(29);
        for (let i = 0; i < 36; i += 1) {
          ctx.fillStyle = "rgba(255, 255, 255, " + (0.18 + rand() * 0.35) + ")";
          ctx.beginPath();
          ctx.ellipse(rand() * w, rand() * h, 40 + rand() * 120, 8 + rand() * 16, rand() * 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }
    return cache.clouds;
  }

  function starfield() {
    if (!cache.stars) {
      cache.stars = canvas(2048, 1024, function (ctx, w, h) {
        fill(ctx, w, h, "#02030c");
        const band = ctx.createLinearGradient(0, h * 0.32, 0, h * 0.7);
        band.addColorStop(0, "rgba(0, 0, 0, 0)");
        band.addColorStop(0.5, "rgba(86, 112, 196, 0.22)");
        band.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = band;
        ctx.fillRect(0, 0, w, h);

        const rand = makeRandom(101);
        for (let i = 0; i < 5200; i += 1) {
          const roll = rand();
          const radius = roll > 0.985 ? 2.1 : roll > 0.93 ? 1.25 : 0.55;
          const tint = rand();
          const color = tint > 0.94 ? "190, 214, 255" : tint < 0.06 ? "255, 226, 196" : "255, 255, 255";
          ctx.fillStyle = "rgba(" + color + ", " + (0.4 + rand() * 0.6) + ")";
          ctx.beginPath();
          ctx.arc(rand() * w, rand() * h, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }
    return cache.stars;
  }

  return {
    forBody: forBody,
    clouds: clouds,
    starfield: starfield
  };
})();
