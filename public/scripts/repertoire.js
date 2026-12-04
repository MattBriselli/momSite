/**
 * Arioso String Quartet — Repertoire Explorer & Search
 */

document.addEventListener("DOMContentLoaded", () => {
  const searchInput = document.querySelector(".searchBar input[name='search']");
  const clearBtn = document.getElementById("repertoire-clear");
  const statusEl = document.getElementById("repertoire-status");
  const noResultsEl = document.getElementById("repertoire-no-results");
  const repBody = document.querySelector(".repBody");
  const navLinks = document.querySelectorAll(".leftRep .nav-link");

  if (!repBody) return;

  const boxes = Array.from(repBody.querySelectorAll(".box"));

  function resetAll() {
    for (const box of boxes) {
      box.hidden = false;
      for (const col of box.querySelectorAll(".leftList, .rightList")) {
        col.hidden = false;
      }
      for (const ul of box.querySelectorAll("ul")) {
        ul.hidden = false;
      }
      for (const li of box.querySelectorAll("li")) {
        li.hidden = false;
      }
    }
    if (noResultsEl) noResultsEl.hidden = true;
    if (statusEl) statusEl.textContent = "";
    if (clearBtn) clearBtn.hidden = true;
  }

  function filterRepertoire(rawQuery) {
    const query = rawQuery.trim().toLowerCase();
    if (!query) {
      resetAll();
      return;
    }

    if (clearBtn) clearBtn.hidden = false;

    let matchingSongs = 0;
    let matchingCategories = 0;

    for (const box of boxes) {
      const headingText = (box.querySelector("h4")?.textContent || "").toLowerCase();
      let boxHasMatch = false;

      for (const col of box.querySelectorAll(".leftList, .rightList")) {
        let colHasMatch = false;

        for (const ul of col.querySelectorAll("ul")) {
          const dataKey = (ul.getAttribute("data-key") || "").toLowerCase();
          const keyMatches = dataKey.includes(query) || headingText.includes(query);
          let ulHasMatch = false;

          for (const li of ul.querySelectorAll("li")) {
            const text = li.textContent.toLowerCase();
            const searchMeta = (li.getAttribute("data-search") || "").toLowerCase();
            if (keyMatches || text.includes(query) || (searchMeta && searchMeta.includes(query))) {
              li.hidden = false;
              ulHasMatch = true;
              matchingSongs++;
            } else {
              li.hidden = true;
            }
          }

          ul.hidden = !ulHasMatch;
          if (ulHasMatch) colHasMatch = true;
        }

        col.hidden = !colHasMatch;
        if (colHasMatch) boxHasMatch = true;
      }

      box.hidden = !boxHasMatch;
      if (boxHasMatch) matchingCategories++;
    }

    if (noResultsEl) {
      noResultsEl.hidden = matchingSongs > 0;
    }

    if (statusEl) {
      statusEl.textContent =
        matchingSongs > 0
          ? `Found ${matchingSongs} matching ${matchingSongs === 1 ? "selection" : "selections"} across ${matchingCategories} ${matchingCategories === 1 ? "category" : "categories"}.`
          : `No selections matched "${rawQuery.trim()}".`;
    }
  }

  let searchTrackTimer;
  if (searchInput) {
    searchInput.addEventListener("input", (event) => {
      const val = event.target.value;
      filterRepertoire(val);
      clearTimeout(searchTrackTimer);
      const trimmed = val.trim();
      if (trimmed.length >= 3 && typeof window.ariosoTrack === "function") {
        searchTrackTimer = setTimeout(() => {
          window.ariosoTrack("repertoire_search", {
            search_term: trimmed.slice(0, 60),
            source: "input"
          });
        }, 800);
      }
    });
  }

  if (clearBtn && searchInput) {
    clearBtn.addEventListener("click", () => {
      searchInput.value = "";
      resetAll();
      searchInput.focus();
    });
  }

  // Quick-search "Ceremony favorites to try" chips
  const searchChips = document.querySelectorAll("[data-search-chip]");
  for (const chip of searchChips) {
    chip.addEventListener("click", () => {
      const term = chip.getAttribute("data-search-chip") || "";
      if (searchInput) {
        searchInput.value = term;
      }
      filterRepertoire(term);
      if (term && typeof window.ariosoTrack === "function") {
        window.ariosoTrack("repertoire_search", {
          search_term: term,
          source: "chip"
        });
      }
      repBody.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  // Category sidebar / horizontal pill active state tracking
  const navAside = document.querySelector(".leftRep");
  const navList = document.querySelector(".leftRep ul");

  function keepNavLinkVisible(link) {
    if (navList && navList.scrollWidth > navList.clientWidth + 1) {
      const listRect = navList.getBoundingClientRect();
      const linkRect = link.getBoundingClientRect();
      const targetLeft =
        navList.scrollLeft +
        (linkRect.left - listRect.left) -
        navList.clientWidth / 2 +
        linkRect.width / 2;
      navList.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
    } else if (navAside && navAside.scrollHeight > navAside.clientHeight + 1) {
      const asideRect = navAside.getBoundingClientRect();
      const linkRect = link.getBoundingClientRect();
      if (linkRect.top < asideRect.top + 8) {
        const targetTop = navAside.scrollTop + (linkRect.top - asideRect.top) - 12;
        navAside.scrollTo({ top: Math.max(0, targetTop), behavior: "smooth" });
      } else if (linkRect.bottom > asideRect.bottom - 8) {
        const targetTop = navAside.scrollTop + (linkRect.bottom - asideRect.bottom) + 12;
        navAside.scrollTo({ top: Math.max(0, targetTop), behavior: "smooth" });
      }
    }
  }

  function setActiveCategoryLink(hash) {
    if (!hash) return;
    for (const link of navLinks) {
      const isMatch = link.getAttribute("href") === hash;
      link.classList.toggle("active", isMatch);
      if (isMatch) {
        keepNavLinkVisible(link);
      }
    }
  }

  for (const link of navLinks) {
    link.addEventListener("click", () => {
      const href = link.getAttribute("href");
      if (searchInput && searchInput.value.trim() !== "") {
        searchInput.value = "";
        resetAll();
      }
      setActiveCategoryLink(href);
    });
  }

  // Highlight active section on scroll
  const sectionHeadings = Array.from(repBody.querySelectorAll(".box h4[id]"));
  if (typeof IntersectionObserver !== "undefined" && sectionHeadings.length > 0) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveCategoryLink(`#${entry.target.id}`);
            break;
          }
        }
      },
      { rootMargin: "-120px 0px -70% 0px", threshold: 0 }
    );

    for (const h4 of sectionHeadings) {
      observer.observe(h4);
    }
  }

  // Handle initial hash on page load
  if (window.location.hash) {
    setActiveCategoryLink(window.location.hash);
  }
});
