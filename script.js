// ==UserScript==
// @name         Netflix Ratings Overlay
// @namespace    https://github.com/shaswat08
// @version      2025-10-18
// @description  Show IMDb, Rotten Tomatoes and MetaCritic ratings below Play button in Netflix modal
// @author       Shaswat Shah
// @match        https://www.netflix.com/*
// @grant        GM_xmlhttpRequest
// @connect      www.omdbapi.com
// ==/UserScript==

(async function () {
  "use strict";

  const API_KEY = ""; //add your API key
  const RATINGS_DIV_CLASS = "nf-rating-overlay";
  let lastInjectedTitle = null;
  let currentModal = null;

  //   fetch ratings from the OMDB api
  const fetchRatings = async (title) => {
    return new Promise((resolve) => {
      GM_xmlhttpRequest({
        method: "GET",
        url: `https://www.omdbapi.com/?t=${encodeURIComponent(
          title
        )}&apikey=${API_KEY}`,
        onload: (res) => {
          try {
            const data = JSON.parse(res.responseText);
            if (data?.Response === "True") {
              const imdb = data.imdbRating || "N/A";
              const metascore = data.Metascore || "N/A";
              const ratingsObj = (data.Ratings || []).find(
                (r) => r.Source === "Rotten Tomatoes"
              );
              const rt = ratingsObj ? ratingsObj.Value : "N/A";
              resolve({
                imdb,
                rt,
                metascore,
              });
            } else {
              resolve({ imdb: "N/A", rt: "N/A", metascore: "N/A" });
            }
          } catch (error) {
            console.log(
              `Error while fetching from the OMDB api: ${error.message}`
            );
            resolve({
              imdb: "N/A",
              rt: "N/A",
              metascore: "N/A",
            });
          }
        },
      });
    });
  };

  //   inject ratings to the netflix modal
  const injectRatings = async (modal) => {
    try {
      if (!modal) return;
      const titleElement = modal.querySelector(
        "div.about-header h3.previewModal--section-header strong"
      );
      if (!titleElement) return;
      const title = titleElement.innerText.trim();
      if (title === lastInjectedTitle) return;
      const oldDiv = modal.querySelector(`.${RATINGS_DIV_CLASS}`);
      if (oldDiv) oldDiv.remove();
      const ratingsDiv = document.createElement("div");
      ratingsDiv.className = RATINGS_DIV_CLASS;
      Object.assign(ratingsDiv.style, {
        fontSize: "15px",
        marginTop: "5px",
        color: "#fff",
        fontWeight: "bold",
        textShadow: "1px 1px 2px rgba(0,0,0,0.8)",
      });
      const { imdb, rt, metascore } = await fetchRatings(title);
      ratingsDiv.innerText = `⭐ IMDb: ${imdb} | 🍅 RT: ${rt} | 🎯 Metascore: ${metascore}`;
      const playButton = Array.from(modal.querySelectorAll("button")).find(
        (btn) => btn.querySelector("span")?.innerText.trim() === "Play"
      );
      if (playButton) {
        playButton.after(ratingsDiv);
        lastInjectedTitle = title;
      }
    } catch (error) {
      console.log(
        `Error while injecting ratings to the modal: ${error.message}`
      );
    }
  };

  //   observer DOM for modal open/close
  let debounceTimeout = null;
  const observer = new MutationObserver(() => {
    clearTimeout(debounceTimeout);
    debounceTimeout = setTimeout(() => {
      const modal = document.querySelector(
        "div.previewModal--container, div.previewModal--player_container"
      );
      if (modal) {
        currentModal = modal;
        injectRatings(modal);
      } else if (currentModal) {
        lastInjectedTitle = null;
        currentModal = null;
      }
    }, 300);
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });
})();
