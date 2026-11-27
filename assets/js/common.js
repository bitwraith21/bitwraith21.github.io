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
})();
