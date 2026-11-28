(function () {
  "use strict";

  document.documentElement.classList.add("js");

  const nav = document.querySelector(".site-nav");

  if (nav) {
    let ticking = false;

    const updateNav = () => {
      nav.classList.toggle("is-scrolled", window.scrollY > 24);
      ticking = false;
    };

    const requestNavUpdate = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(updateNav);
    };

    updateNav();
    window.addEventListener("scroll", requestNavUpdate, { passive: true });
  }

  document.querySelectorAll("[data-year]").forEach((node) => {
    node.textContent = String(new Date().getFullYear());
  });

  const showStaticFallback = () => {
    document.querySelectorAll(".stage").forEach((stage) => {
      if (!stage.classList.contains("is-ready")) {
        stage.classList.add("is-fallback");
      }
    });
  };

  window.addEventListener("error", showStaticFallback);
  window.addEventListener("unhandledrejection", showStaticFallback);
  window.addEventListener("load", () => {
    window.setTimeout(() => {
      document.querySelectorAll(".stage").forEach((stage) => {
        if (!stage.classList.contains("is-ready")) showStaticFallback();
      });
    }, 15000);
  });

  const syncLatestReleases = () => {
    const containers = document.querySelectorAll("[data-release-repo]");
    if (!containers.length || typeof window.fetch !== "function") return;

    const redirectToReleases = (container, repo) => {
      const releasesUrl = `https://github.com/${repo}/releases/latest`;

      container.querySelectorAll("[data-release-link]").forEach((link) => {
        link.href = releasesUrl;
        link.removeAttribute("download");
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.classList.remove("btn--download");

        const fallbackText = link.dataset.releaseFallbackText;
        if (fallbackText) {
          const arrow = link.querySelector(".btn__arrow, .release-arrow");
          link.textContent = `${fallbackText} `;
          if (arrow) {
            arrow.textContent = "↗";
            link.appendChild(arrow);
          } else {
            link.appendChild(document.createTextNode("↗"));
          }
        }
      });

      container.querySelectorAll("[data-release-version]").forEach((node) => {
        node.textContent = "Latest release";
      });
    };

    containers.forEach((container) => {
      const repo = (container.dataset.releaseRepo || "").trim();
      if (!repo) return;

      const ext = (container.dataset.releaseExt || ".msi").toLowerCase();
      const apiUrl = `https://api.github.com/repos/${repo}/releases/latest`;

      window
        .fetch(apiUrl, { headers: { Accept: "application/vnd.github+json" } })
        .then((res) => {
          if (!res.ok) {
            redirectToReleases(container, repo);
            return null;
          }
          return res.json();
        })
        .then((data) => {
          if (!data) return;
          if (!Array.isArray(data.assets)) {
            redirectToReleases(container, repo);
            return;
          }

          const matching = data.assets.filter(
            (asset) =>
              asset &&
              typeof asset.name === "string" &&
              typeof asset.browser_download_url === "string" &&
              asset.name.toLowerCase().endsWith(ext)
          );
          const picked =
            matching.find((asset) => /win|x64/i.test(asset.name)) || matching[0];
          if (!picked) {
            redirectToReleases(container, repo);
            return;
          }

          container.querySelectorAll("[data-release-link]").forEach((link) => {
            link.href = picked.browser_download_url;
            link.setAttribute("download", picked.name);
          });

          const version =
            typeof data.tag_name === "string" ? data.tag_name.trim() : "";
          if (version) {
            container.querySelectorAll("[data-release-version]").forEach((node) => {
              node.textContent = version;
            });
          }
        })
        .catch(() => {
          redirectToReleases(container, repo);
        });
    });
  };

  syncLatestReleases();
})();
