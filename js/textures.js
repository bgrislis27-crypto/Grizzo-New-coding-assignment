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
  }
};
