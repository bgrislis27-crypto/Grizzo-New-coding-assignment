// Real planet photographs, prepared as flat maps that wrap around a sphere.
// The files live in assets/textures/. They come from Solar System Scope
// and are based on NASA imagery (CC BY 4.0). See the README for credit.

const Textures = {
  forBody: function (id) {
    return "assets/textures/" + id + ".jpg";
  },

  clouds: function () {
    return "assets/textures/earth-clouds.png";
  },

  rings: function () {
    return "assets/textures/saturn-ring.png";
  },

  starfield: function () {
    return "assets/textures/stars.jpg";
  },

  // A gray, cratered moon drawn here so the project does not need another image file.
  moon: function () {
    return painted(function (ctx, w, h) {
      ctx.fillStyle = "#b7b4ae";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i += 1) {
        const x = (i * 97) % w;
        const y = (i * 53) % h;
        const radius = 4 + (i % 5) * 3;
        ctx.fillStyle = i % 2 ? "#8e8b84" : "#dedad3";
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  },

  // Soft glow used behind the Sun. The center stays clear so the photo shows through.
  nebula: function () {
    return painted(function (ctx, size) {
      ctx.clearRect(0, 0, size, size);
      const blue = ctx.createRadialGradient(size * 0.45, size * 0.55, 10, size * 0.45, size * 0.55, size * 0.42);
      blue.addColorStop(0, "rgba(120, 190, 255, 0.55)");
      blue.addColorStop(0.45, "rgba(40, 80, 180, 0.22)");
      blue.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = blue;
      ctx.fillRect(0, 0, size, size);
      const gold = ctx.createRadialGradient(size * 0.7, size * 0.62, 8, size * 0.7, size * 0.62, size * 0.28);
      gold.addColorStop(0, "rgba(255, 170, 70, 0.35)");
      gold.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = gold;
      ctx.fillRect(0, 0, size, size);
    }, true);
  },

  corona: function () {
    return painted(function (ctx, size) {
      const glow = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.48);
      glow.addColorStop(0, "rgba(255, 244, 210, 0.15)");
      glow.addColorStop(0.35, "rgba(255, 176, 70, 0.45)");
      glow.addColorStop(0.7, "rgba(255, 120, 40, 0.12)");
      glow.addColorStop(1, "rgba(255, 80, 20, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, size, size);
    }, true);
  }
};

function painted(draw, square) {
  const canvas = document.createElement("canvas");
  canvas.width = square ? 512 : 512;
  canvas.height = square ? 512 : 256;
  draw(canvas.getContext("2d"), canvas.width, canvas.height);
  return canvas.toDataURL("image/png");
}
