// Five short questions. Answers match the facts shown on the planets.

const Quiz = (function () {
  const questions = [
    {
      question: "Which planet is closest to the Sun?",
      choices: ["Venus", "Mercury", "Mars", "Earth"],
      answer: 1
    },
    {
      question: "Which planet is famous for its bright rings?",
      choices: ["Jupiter", "Neptune", "Saturn", "Uranus"],
      answer: 2
    },
    {
      question: "Which planet is often called the Red Planet?",
      choices: ["Mars", "Venus", "Mercury", "Jupiter"],
      answer: 0
    },
    {
      question: "About how long is a year on Neptune?",
      choices: ["88 Earth days", "12 Earth years", "84 Earth years", "165 Earth years"],
      answer: 3
    },
    {
      question: "Which planet has the strongest gravity?",
      choices: ["Earth", "Jupiter", "Saturn", "Neptune"],
      answer: 1
    }
  ];

  let open = false;
  let index = 0;
  let score = 0;
  let phase = "ask";
  let feedback = "";

  function view() {
    if (!open) {
      return { open: false };
    }

    if (phase === "done") {
      return {
        open: true,
        done: true,
        score: score,
        total: questions.length,
        feedback: score === questions.length
          ? "Excellent. You know this solar system well."
          : "Review the planets, then try the quiz again."
      };
    }

    const current = questions[index];
    return {
      open: true,
      done: false,
      index: index,
      total: questions.length,
      question: current.question,
      choices: current.choices,
      phase: phase,
      feedback: feedback,
      score: score
    };
  }

  return {
    view: view,

    open: function () {
      open = true;
      index = 0;
      score = 0;
      phase = "ask";
      feedback = "";
    },

    close: function () {
      open = false;
    },

    choose: function (choiceIndex) {
      if (!open || phase !== "ask") {
        return;
      }
      const current = questions[index];
      const correct = choiceIndex === current.answer;
      if (correct) {
        score += 1;
      }
      feedback = correct
        ? "Correct!"
        : "Not quite. The answer is " + current.choices[current.answer] + ".";
      phase = "feedback";
    },

    next: function () {
      if (phase !== "feedback") {
        return;
      }
      index += 1;
      feedback = "";
      if (index >= questions.length) {
        phase = "done";
      } else {
        phase = "ask";
      }
    }
  };
})();
