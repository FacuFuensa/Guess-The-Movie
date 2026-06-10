(function () {
  const { MOVIES } = window.MovieCatalog;
  const {
    evaluateGuess,
    findMovieByGuess,
    filterMovies,
    getHintState,
    pickRandomMovie,
  } = window.GuessMovieCore;

  const elements = {
    attemptedCount: document.getElementById("attemptedCount"),
    attemptedFeedback: document.getElementById("attemptFeedback"),
    attemptedList: document.getElementById("attemptedList"),
    bestValue: document.getElementById("bestValue"),
    emojiBoard: document.getElementById("emojiBoard"),
    emptyAttempts: document.getElementById("emptyAttempts"),
    emptyHints: document.getElementById("emptyHints"),
    guessForm: document.getElementById("guessForm"),
    guessInput: document.getElementById("guessInput"),
    hintCountdown: document.getElementById("hintCountdown"),
    hintsList: document.getElementById("hintsList"),
    movieCount: document.getElementById("movieCount"),
    nextButton: document.getElementById("nextButton"),
    roundLabel: document.getElementById("roundLabel"),
    scoreValue: document.getElementById("scoreValue"),
    skipButton: document.getElementById("skipButton"),
    stage: document.getElementById("stage"),
    statusMessage: document.getElementById("statusMessage"),
    streakValue: document.getElementById("streakValue"),
    suggestions: document.getElementById("suggestions"),
    wrongValue: document.getElementById("wrongValue"),
  };

  const bestKey = "guessMovieBestStreak";
  const state = {
    attemptedMovieIds: new Set(),
    attemptedMovies: [],
    best: readBestStreak(),
    currentMovie: null,
    previousMovieId: null,
    round: 0,
    score: 0,
    solved: false,
    streak: 0,
    wrongAttempts: 0,
  };

  function readBestStreak() {
    try {
      return Number(localStorage.getItem(bestKey)) || 0;
    } catch (error) {
      return 0;
    }
  }

  function saveBestStreak(value) {
    try {
      localStorage.setItem(bestKey, String(value));
    } catch (error) {
      // Some browsers block localStorage for local files.
    }
  }

  function startRound() {
    state.currentMovie = pickRandomMovie(MOVIES, state.previousMovieId);
    state.previousMovieId = state.currentMovie.id;
    state.round += 1;
    state.solved = false;
    state.attemptedMovieIds = new Set();
    state.attemptedMovies = [];
    state.wrongAttempts = 0;

    elements.guessInput.disabled = false;
    elements.guessInput.value = "";
    elements.nextButton.disabled = true;
    elements.skipButton.disabled = false;

    setStatus("Nueva película en cartelera.", "");
    setAttemptFeedback("", "");
    renderAll();
    hideSuggestions();
    playRoundAnimation();

    requestAnimationFrame(() => elements.guessInput.focus());
  }

  function renderAll() {
    renderMovie();
    renderHints();
    renderAttempts();
    renderStats();
  }

  function renderMovie() {
    elements.roundLabel.textContent = `Ronda ${state.round}`;
    elements.emojiBoard.replaceChildren(
      ...state.currentMovie.emojis.map((emoji, index) => {
        const tile = document.createElement("div");
        tile.className = "emoji-tile";
        tile.textContent = emoji;
        tile.style.animationDelay = `${index * 90}ms`;
        tile.setAttribute("aria-label", `Emoji ${index + 1}: ${emoji}`);
        return tile;
      })
    );
  }

  function playRoundAnimation() {
    elements.stage.classList.remove("round-pop");
    void elements.stage.offsetWidth;
    elements.stage.classList.add("round-pop");
  }

  function renderHints() {
    const hints = getHintState(state.currentMovie, state.wrongAttempts);
    elements.hintsList.replaceChildren(
      ...hints.map((hint) => {
        const item = document.createElement("li");
        item.textContent = hint;
        return item;
      })
    );

    elements.emptyHints.hidden = hints.length > 0;
  }

  function renderStats() {
    const hintsShown = getHintState(state.currentMovie, state.wrongAttempts).length;
    const allHintsShown = hintsShown >= state.currentMovie.hints.length;
    const nextHint = allHintsShown ? 0 : state.wrongAttempts % 3 === 0 ? 3 : 3 - (state.wrongAttempts % 3);

    elements.bestValue.textContent = state.best;
    elements.hintCountdown.textContent = nextHint;
    elements.movieCount.textContent = MOVIES.length;
    elements.scoreValue.textContent = state.score;
    elements.streakValue.textContent = state.streak;
    elements.wrongValue.textContent = state.wrongAttempts;
  }

  function setStatus(message, type) {
    elements.statusMessage.textContent = message;
    elements.statusMessage.className = type ? `status ${type}` : "status";
  }

  function setAttemptFeedback(message, type) {
    elements.attemptedFeedback.textContent = message;
    elements.attemptedFeedback.hidden = !message;
    elements.attemptedFeedback.className = type ? `attempt-feedback ${type}` : "attempt-feedback";
  }

  function renderAttempts() {
    elements.attemptedCount.textContent = state.attemptedMovies.length;
    elements.emptyAttempts.hidden = state.attemptedMovies.length > 0;
    elements.attemptedList.replaceChildren(
      ...state.attemptedMovies.map((movie) => {
        const item = document.createElement("li");
        item.textContent = movie.title;
        return item;
      })
    );
  }

  function addAttemptedMovie(movie) {
    if (state.attemptedMovieIds.has(movie.id)) {
      return;
    }

    state.attemptedMovieIds.add(movie.id);
    state.attemptedMovies.unshift(movie);
    renderAttempts();
  }

  function updateInputFeedback() {
    const movie = findMovieByGuess(elements.guessInput.value, MOVIES);

    if (movie && state.attemptedMovieIds.has(movie.id)) {
      setAttemptFeedback(`Ya intentaste ${movie.title}. Probá otra película.`, "warning");
      return;
    }

    setAttemptFeedback("", "");
  }

  function renderSuggestions() {
    const query = elements.guessInput.value;
    const matches = filterMovies(query, MOVIES, 7);

    if (state.solved || matches.length === 0) {
      hideSuggestions();
      return;
    }

    const items = matches.map((movie) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      const title = document.createElement("span");
      const year = document.createElement("small");
      const attempted = state.attemptedMovieIds.has(movie.id);

      button.type = "button";
      button.setAttribute("role", "option");
      title.textContent = movie.title;
      year.textContent = attempted ? "Intentada" : movie.year;

      if (attempted) {
        button.disabled = true;
        button.classList.add("attempted");
        button.setAttribute("aria-disabled", "true");
      }

      button.append(title, year);
      button.addEventListener("click", () => {
        elements.guessInput.value = movie.title;
        updateInputFeedback();
        hideSuggestions();
        elements.guessInput.focus();
      });

      item.append(button);
      return item;
    });

    elements.suggestions.replaceChildren(...items);
    elements.suggestions.hidden = false;
    elements.guessInput.setAttribute("aria-expanded", "true");
  }

  function hideSuggestions() {
    elements.suggestions.hidden = true;
    elements.suggestions.replaceChildren();
    elements.guessInput.setAttribute("aria-expanded", "false");
  }

  function submitGuess(value) {
    const guess = String(value || elements.guessInput.value).trim();

    if (state.solved) {
      return;
    }

    if (!guess) {
      setStatus("Escribe una película antes de adivinar.", "error");
      setAttemptFeedback("", "");
      return;
    }

    const guessedMovie = findMovieByGuess(guess, MOVIES);

    if (!guessedMovie) {
      setStatus("Esa no está en el catálogo. Elegí una película de las opciones.", "error");
      setAttemptFeedback("No cuenta como intento hasta que sea una película válida.", "error");
      renderSuggestions();
      return;
    }

    if (state.attemptedMovieIds.has(guessedMovie.id)) {
      setStatus(`${guessedMovie.title} ya fue intentada en esta ronda. Elegí otra.`, "error");
      setAttemptFeedback(`Ya intentaste ${guessedMovie.title}.`, "warning");
      hideSuggestions();
      elements.guessInput.select();
      return;
    }

    const hintsBefore = getHintState(state.currentMovie, state.wrongAttempts);
    const result = evaluateGuess(guessedMovie.title, state.currentMovie, state.wrongAttempts);
    hideSuggestions();

    if (result.correct) {
      const bonus = Math.max(8, 32 - state.wrongAttempts * 4);

      state.solved = true;
      state.score += bonus;
      state.streak += 1;

      if (state.streak > state.best) {
        state.best = state.streak;
        saveBestStreak(state.best);
      }

      elements.guessInput.disabled = true;
      elements.nextButton.disabled = false;
      elements.skipButton.disabled = true;
      setAttemptFeedback("", "");
      setStatus(`Correcto: ${state.currentMovie.title}. +${bonus} puntos.`, "success");
      launchSuccessBurst();
      renderStats();
      return;
    }

    addAttemptedMovie(guessedMovie);
    state.wrongAttempts = result.wrongAttempts;
    renderHints();
    renderStats();

    const hintsAfter = getHintState(state.currentMovie, state.wrongAttempts);

    if (result.unlocksHint && hintsAfter.length > hintsBefore.length) {
      setStatus("No es esa. Se desbloqueó una pista.", "hint");
    } else if (hintsAfter.length >= state.currentMovie.hints.length) {
      setStatus("No es esa. Ya están todas las pistas.", "error");
    } else {
      const word = result.remainingUntilHint === 1 ? "intento" : "intentos";
      setStatus(`No es esa. Te faltan ${result.remainingUntilHint} ${word} para una pista.`, "error");
    }

    elements.guessInput.select();
    updateInputFeedback();
  }

  function skipRound() {
    if (state.solved) {
      return;
    }

    state.solved = true;
    state.streak = 0;
    elements.guessInput.disabled = true;
    elements.nextButton.disabled = false;
    elements.skipButton.disabled = true;
    hideSuggestions();
    setAttemptFeedback("", "");
    setStatus(`Era: ${state.currentMovie.title}.`, "hint");
    renderStats();
  }

  function launchSuccessBurst() {
    const fragment = document.createDocumentFragment();

    for (let index = 0; index < 18; index += 1) {
      const sparkle = document.createElement("span");
      sparkle.className = "sparkle";
      sparkle.textContent = index % 3 === 0 ? "★" : "•";
      sparkle.style.setProperty("--x", `${Math.random() * 360 - 180}px`);
      sparkle.style.setProperty("--y", `${Math.random() * -180 - 60}px`);
      sparkle.style.setProperty("--delay", `${index * 18}ms`);
      fragment.append(sparkle);
      window.setTimeout(() => sparkle.remove(), 900 + index * 18);
    }

    elements.stage.append(fragment);
  }

  elements.guessForm.addEventListener("submit", (event) => {
    event.preventDefault();
    submitGuess();
  });

  elements.guessInput.addEventListener("input", () => {
    renderSuggestions();
    updateInputFeedback();
  });
  elements.guessInput.addEventListener("focus", renderSuggestions);
  elements.guessInput.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      hideSuggestions();
    }
  });

  elements.nextButton.addEventListener("click", startRound);
  elements.skipButton.addEventListener("click", skipRound);
  document.addEventListener("click", (event) => {
    if (!elements.guessForm.contains(event.target)) {
      hideSuggestions();
    }
  });

  startRound();
})();
