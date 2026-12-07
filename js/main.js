// Connects the on-screen buttons to the solar system.
// The same actions run when a VR controller button is pressed.

(function () {
  const loading = document.getElementById("loading");

  function text(id, value) {
    document.getElementById(id).textContent = value;
  }

  function renderAll() {
    const ui = OrbitVR.getUiState();
    const pause = document.getElementById("pause-btn");
    const labels = document.getElementById("labels-btn");
    const speed = document.getElementById("speed");

    pause.textContent = ui.orbitsPaused ? "Resume orbits" : "Pause orbits";
    pause.setAttribute("aria-pressed", String(ui.orbitsPaused));
    labels.textContent = ui.labelsVisible ? "Hide labels" : "Show labels";
    labels.setAttribute("aria-pressed", String(!ui.labelsVisible));
    const fly = document.getElementById("fly-btn");
    fly.textContent = ui.flying ? "Stop flying" : "Fly through";
    fly.classList.toggle("is-on", ui.flying);
    const tour = document.getElementById("tour-btn");
    tour.textContent = ui.tour ? "Stop tour" : "Tour";
    tour.classList.toggle("is-on", ui.tour);
    const sound = document.getElementById("sound-btn");
    sound.textContent = ui.soundOn ? "Sound on" : "Sound";
    sound.classList.toggle("is-on", ui.soundOn);
    const belt = document.getElementById("belt-btn");
    belt.textContent = ui.beltVisible ? "Hide belt" : "Show belt";
    belt.setAttribute("aria-pressed", String(!ui.beltVisible));
    text("speed-label", OrbitVR.formatSpeed(ui.speed));
    if (document.activeElement !== speed) {
      speed.value = String(ui.speed);
    }

    const card = document.getElementById("info-card");
    if (!ui.info) {
      card.classList.remove("is-open");
    } else {
      card.classList.add("is-open");
      text("info-name", ui.info.name);
      text("info-kind", ui.info.kindLabel);
      text("info-distance-label", ui.info.distanceTitle);
      text("info-distance", ui.info.distance);
      text("info-temperature", ui.info.temperature);
      text("info-diameter", ui.info.diameter);
      text("info-gravity", ui.info.gravity);
      text("info-year", ui.info.year);
      text("info-fact-0", ui.info.facts[0]);
      text("info-fact-1", ui.info.facts[1]);
    }

    document.querySelectorAll("#planet-list button").forEach(function (button) {
      button.classList.toggle("is-selected", ui.info && button.dataset.id === ui.info.id);
    });

    renderQuiz(ui.quiz);
  }

  function renderQuiz(quiz) {
    const modal = document.getElementById("quiz");
    const choices = document.getElementById("quiz-choices");
    const next = document.getElementById("quiz-next");

    if (!quiz.open) {
      modal.hidden = true;
      return;
    }

    modal.hidden = false;
    choices.replaceChildren();

    if (quiz.done) {
      text("quiz-progress", "Finished");
      text("quiz-question", "You scored " + quiz.score + " / " + quiz.total + ".");
      text("quiz-feedback", quiz.feedback);
      next.hidden = false;
      next.textContent = "Try again";
      return;
    }

    text("quiz-progress", "Question " + (quiz.index + 1) + " of " + quiz.total);
    text("quiz-question", quiz.question);
    text("quiz-feedback", quiz.feedback || "");
    next.hidden = quiz.phase !== "feedback";
    next.textContent = "Next";

    if (quiz.phase !== "ask") {
      return;
    }

    quiz.choices.forEach(function (choice, index) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = choice;
      button.addEventListener("click", function () {
        OrbitVR.answerQuiz(index);
      });
      choices.appendChild(button);
    });
  }

  function bindUi() {
    document.getElementById("fly-btn").addEventListener("click", OrbitVR.toggleFly);
    document.getElementById("tour-btn").addEventListener("click", OrbitVR.toggleTour);
    document.getElementById("sound-btn").addEventListener("click", OrbitVR.toggleSound);
    document.getElementById("overview-btn").addEventListener("click", OrbitVR.showOverview);
    document.getElementById("overview-btn-bar").addEventListener("click", OrbitVR.showOverview);
    document.getElementById("sidebar-toggle").addEventListener("click", function () {
      const sidebar = document.getElementById("sidebar");
      const open = sidebar.classList.toggle("is-collapsed");
      this.setAttribute("aria-expanded", String(!open));
    });
    const list = document.getElementById("planet-list");
    SOLAR_BODIES.filter(function (body) {
      return body.kind === "planet";
    }).forEach(function (body) {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.id = body.id;
      button.innerHTML = "<span class=\"swatch\" style=\"background-image:url(assets/textures/" + body.id + ".jpg)\"></span><span>" + body.name + "</span>";
      button.addEventListener("click", function () {
        OrbitVR.select(body.id);
      });
      item.appendChild(button);
      list.appendChild(item);
    });
    document.getElementById("pause-btn").addEventListener("click", OrbitVR.togglePause);
    document.getElementById("labels-btn").addEventListener("click", OrbitVR.toggleLabels);
    document.getElementById("belt-btn").addEventListener("click", OrbitVR.toggleBelt);
    document.getElementById("surprise-btn").addEventListener("click", OrbitVR.surprise);
    document.getElementById("reset-btn").addEventListener("click", OrbitVR.reset);
    document.getElementById("quiz-btn").addEventListener("click", OrbitVR.openQuiz);
    document.getElementById("close-info").addEventListener("click", OrbitVR.closeInfo);
    document.getElementById("quiz-close").addEventListener("click", OrbitVR.closeQuiz);
    document.getElementById("quiz-next").addEventListener("click", OrbitVR.nextQuiz);
    document.getElementById("speed").addEventListener("input", function (event) {
      OrbitVR.setSpeed(event.target.value);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        if (Quiz.view().open) {
          OrbitVR.closeQuiz();
        } else {
          OrbitVR.closeInfo();
        }
      }
      if (event.key === " " && event.target === document.body) {
        event.preventDefault();
        OrbitVR.togglePause();
      }
    });
  }

  function showError(message) {
    loading.classList.remove("is-hidden");
    loading.textContent = message;
  }

  function start() {
    if (!window.AFRAME) {
      showError("A-Frame did not load. Check your internet connection and refresh.");
      return;
    }

    try {
      OrbitVR.setUpdater(renderAll);
      OrbitVR.init();
      bindUi();
      renderAll();
      loading.classList.add("is-hidden");
    } catch (error) {
      console.error(error);
      showError("Could not start OrbitVR: " + error.message);
    }
  }

  const scene = document.querySelector("a-scene");
  if (scene.hasLoaded) {
    start();
  } else {
    scene.addEventListener("loaded", start);
  }
})();
