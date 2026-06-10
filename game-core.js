(function (root) {
  function normalizeTitle(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/&/g, " y ")
      .replace(/[’']/g, "")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim()
      .replace(/\s+/g, " ")
      .toLowerCase();
  }

  function acceptedTitles(movie) {
    return [movie.title, ...(movie.aliases || [])].map(normalizeTitle);
  }

  function scoreMovie(query, movie) {
    const normalizedOptions = acceptedTitles(movie);
    let bestScore = 0;

    for (const option of normalizedOptions) {
      if (option === query) {
        bestScore = Math.max(bestScore, 1000);
      } else if (option.startsWith(query)) {
        bestScore = Math.max(bestScore, 800 - option.length);
      } else if (option.split(" ").some((word) => word.startsWith(query))) {
        bestScore = Math.max(bestScore, 650 - option.length);
      } else if (option.includes(query)) {
        bestScore = Math.max(bestScore, 450 - option.indexOf(query));
      }
    }

    return bestScore;
  }

  function filterMovies(query, movies, limit) {
    const normalizedQuery = normalizeTitle(query);

    if (!normalizedQuery) {
      return [];
    }

    return movies
      .map((movie) => ({
        movie,
        score: scoreMovie(normalizedQuery, movie),
      }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score || a.movie.title.localeCompare(b.movie.title, "es"))
      .slice(0, limit || 8)
      .map((entry) => entry.movie);
  }

  function isCorrectGuess(input, movie) {
    const normalizedInput = normalizeTitle(input);

    if (!normalizedInput) {
      return false;
    }

    return acceptedTitles(movie).includes(normalizedInput);
  }

  function findMovieByGuess(input, movies) {
    const normalizedInput = normalizeTitle(input);

    if (!normalizedInput) {
      return null;
    }

    return movies.find((movie) => acceptedTitles(movie).includes(normalizedInput)) || null;
  }

  function isDuplicateAttempt(input, movies, attemptedMovieIds) {
    const movie = findMovieByGuess(input, movies);

    return Boolean(movie && attemptedMovieIds.has(movie.id));
  }

  function evaluateGuess(input, movie, currentWrongAttempts) {
    const wrongAttemptsSoFar = Number(currentWrongAttempts) || 0;

    if (isCorrectGuess(input, movie)) {
      return {
        correct: true,
        wrongAttempts: wrongAttemptsSoFar,
        remainingUntilHint: 0,
        unlocksHint: false,
      };
    }

    const wrongAttempts = wrongAttemptsSoFar + 1;
    const remainder = wrongAttempts % 3;

    return {
      correct: false,
      wrongAttempts,
      remainingUntilHint: remainder === 0 ? 0 : 3 - remainder,
      unlocksHint: remainder === 0,
    };
  }

  function getHintState(movie, wrongAttempts) {
    const hintCount = Math.min(movie.hints.length, Math.floor((Number(wrongAttempts) || 0) / 3));
    return movie.hints.slice(0, hintCount);
  }

  function pickRandomMovie(movies, previousMovieId) {
    if (!Array.isArray(movies) || movies.length === 0) {
      throw new Error("Movie list is empty.");
    }

    if (movies.length === 1) {
      return movies[0];
    }

    let candidate = movies[Math.floor(Math.random() * movies.length)];

    while (candidate.id === previousMovieId) {
      candidate = movies[Math.floor(Math.random() * movies.length)];
    }

    return candidate;
  }

  const api = {
    acceptedTitles,
    evaluateGuess,
    findMovieByGuess,
    filterMovies,
    getHintState,
    isDuplicateAttempt,
    isCorrectGuess,
    normalizeTitle,
    pickRandomMovie,
  };

  root.GuessMovieCore = api;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
