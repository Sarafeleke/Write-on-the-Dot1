/* ==========================================================================
   Write on the Dot - Shared JavaScript
   Vanilla JS only. Used across all pages.
   ========================================================================== */
(function () {
  "use strict";

  var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* -----------------------------------------------------------------------
     1. Mobile navigation (hamburger menu)
     ----------------------------------------------------------------------- */
  var navToggle = document.getElementById("navToggle");
  var primaryNav = document.getElementById("primaryNav");

  function setNav(open) {
    if (!navToggle || !primaryNav) return;
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    primaryNav.classList.toggle("open", open);
    document.body.classList.toggle("nav-open", open);
  }

  if (navToggle && primaryNav) {
    navToggle.addEventListener("click", function () {
      setNav(navToggle.getAttribute("aria-expanded") !== "true");
    });

    // Close the menu when a link inside it is chosen
    primaryNav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setNav(false);
    });

    // Close with Escape and return focus to the toggle
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && primaryNav.classList.contains("open")) {
        setNav(false);
        navToggle.focus();
      }
    });

    // Reset when resizing up to desktop
    window.matchMedia("(min-width: 961px)").addEventListener("change", function (mq) {
      if (mq.matches) setNav(false);
    });
  }

  /* -----------------------------------------------------------------------
     2. Active navigation highlighting (based on current file name)
     ----------------------------------------------------------------------- */
  var currentPage = window.location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-link").forEach(function (link) {
    if (link.getAttribute("href") === currentPage) {
      link.classList.add("active");
      link.setAttribute("aria-current", "page");
    }
  });

  /* -----------------------------------------------------------------------
     3. Sticky header shadow + back-to-top visibility
     ----------------------------------------------------------------------- */
  var header = document.getElementById("siteHeader");
  var backToTop = document.getElementById("backToTop");
  var ticking = false;

  function onScroll() {
    var y = window.scrollY;
    if (header) header.classList.toggle("scrolled", y > 10);
    if (backToTop) backToTop.classList.toggle("visible", y > 600);
    ticking = false;
  }

  window.addEventListener("scroll", function () {
    if (!ticking) {
      window.requestAnimationFrame(onScroll);
      ticking = true;
    }
  }, { passive: true });
  onScroll();

  if (backToTop) {
    backToTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
    });
  }

  /* -----------------------------------------------------------------------
     4. Scroll-triggered reveal animations (Intersection Observer)
     ----------------------------------------------------------------------- */
  var revealEls = document.querySelectorAll(".reveal");

  // Stagger items that share a grid for a refined cascading effect
  document.querySelectorAll(".services-grid, .benefits-grid").forEach(function (grid) {
    Array.prototype.forEach.call(grid.children, function (child, i) {
      child.style.setProperty("--reveal-delay", (i % 3) * 0.08 + "s");
    });
  });

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  } else {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          // Clear stagger delay after reveal so hover effects stay responsive
          setTimeout(function () { entry.target.style.removeProperty("--reveal-delay"); }, 1200);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

    revealEls.forEach(function (el) { observer.observe(el); });
  }

  /* -----------------------------------------------------------------------
     5. Opening logo intro: remove the overlay once it has lifted away,
     or immediately if the visitor clicks / presses a key to skip it.
     ----------------------------------------------------------------------- */
  var intro = document.getElementById("introScreen");
  if (intro) {
    if (!document.documentElement.classList.contains("intro")) {
      intro.remove();
    } else {
      var removeIntro = function () {
        if (!intro.parentNode) return;
        intro.remove();
        document.querySelectorAll(".animate-in").forEach(function (el) { el.style.animationDelay = "0s"; });
      };
      intro.addEventListener("animationend", function (e) {
        if (e.target === intro) removeIntro();
      });
      intro.addEventListener("click", removeIntro);
      document.addEventListener("keydown", removeIntro, { once: true });
    }
  }

  /* -----------------------------------------------------------------------
     6. Placeholder links (details still to be confirmed)
     Prevents "#" links from jumping to the top of the page.
     ----------------------------------------------------------------------- */
  document.querySelectorAll("[data-placeholder-link]").forEach(function (link) {
    link.addEventListener("click", function (e) { e.preventDefault(); });
  });

  /* -----------------------------------------------------------------------
     7. Contact form — AJAX submission via FormSubmit, with validation,
     honeypot spam protection and a confirmation message.
     ----------------------------------------------------------------------- */
  var contactForm = document.getElementById("contactForm");
  if (contactForm) {
    var formStatus = document.getElementById("formStatus");
    var formSuccess = document.getElementById("formSuccess");
    var submitBtn = document.getElementById("cfSubmit");

    // Clear the invalid flag as soon as the visitor fixes a field
    contactForm.addEventListener("input", function (e) {
      if (e.target.classList) e.target.classList.remove("invalid");
    });

    contactForm.addEventListener("submit", function (e) {
      e.preventDefault();

      // Validation: flag empty required / malformed fields
      var valid = contactForm.checkValidity();
      Array.prototype.forEach.call(contactForm.elements, function (field) {
        if (field.willValidate && !field.checkValidity()) field.classList.add("invalid");
      });
      if (!valid) {
        formStatus.hidden = false;
        formStatus.className = "form-status error";
        formStatus.textContent = "Please complete the highlighted fields and try again.";
        var firstInvalid = contactForm.querySelector(".invalid");
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      submitBtn.disabled = true;
      submitBtn.innerHTML = "Sending&hellip;";
      formStatus.hidden = true;

      var data = new FormData(contactForm);
      fetch("https://formsubmit.co/ajax/alex@writeonthedot.com", {
        method: "POST",
        headers: { "Accept": "application/json" },
        body: data
      }).then(function (res) {
        if (!res.ok) throw new Error("Request failed");
        return res.json();
      }).then(function () {
        contactForm.hidden = true;
        formSuccess.hidden = false;
        formSuccess.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "center" });
      }).catch(function () {
        formStatus.hidden = false;
        formStatus.className = "form-status error";
        formStatus.textContent = "Sorry, your message could not be sent. Please email us directly at alex@writeonthedot.com.";
        submitBtn.disabled = false;
        submitBtn.innerHTML = "Send Message <i class=\"fa-solid fa-paper-plane\" aria-hidden=\"true\"></i>";
      });
    });
  }

  /* -----------------------------------------------------------------------
     8. Hero switcher: Virtual Assistance / Website Design (interactive)
     ----------------------------------------------------------------------- */
  var heroSwitch = document.querySelector("[data-hero-switch]");
  if (heroSwitch) {
    var hsTabs = Array.prototype.slice.call(heroSwitch.querySelectorAll(".hs-tab"));
    var hsPanels = Array.prototype.slice.call(heroSwitch.querySelectorAll(".hs-panel"));
    var hsTimer = null;
    var hsStopped = prefersReducedMotion;
    var hsCurrent = 0;

    var hsRestartBar = function () {
      heroSwitch.classList.remove("is-auto");
      void heroSwitch.offsetWidth;
      if (!hsStopped) heroSwitch.classList.add("is-auto");
    };
    var hsShow = function (index, focus) {
      hsCurrent = index;
      hsTabs.forEach(function (tab, n) {
        var on = n === index;
        tab.classList.toggle("is-active", on);
        tab.setAttribute("aria-selected", on ? "true" : "false");
        tab.tabIndex = on ? 0 : -1;
        hsPanels[n].classList.toggle("is-active", on);
      });
      if (focus) hsTabs[index].focus();
      hsRestartBar();
    };
    var hsSchedule = function () {
      clearInterval(hsTimer);
      if (hsStopped) return;
      hsTimer = setInterval(function () { hsShow((hsCurrent + 1) % hsTabs.length, false); }, 7000);
    };
    var hsStop = function () {
      hsStopped = true;
      clearInterval(hsTimer);
      heroSwitch.classList.remove("is-auto");
    };

    hsTabs.forEach(function (tab, n) {
      tab.addEventListener("click", function () { hsStop(); hsShow(n, false); });
      tab.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          hsStop();
          hsShow((n + (e.key === "ArrowRight" ? 1 : hsTabs.length - 1)) % hsTabs.length, true);
        }
      });
    });
    heroSwitch.addEventListener("mouseenter", function () { clearInterval(hsTimer); heroSwitch.classList.remove("is-auto"); });
    heroSwitch.addEventListener("mouseleave", function () { if (!hsStopped) { hsRestartBar(); hsSchedule(); } });
    heroSwitch.addEventListener("focusin", function () { clearInterval(hsTimer); });

    // Virtual assistance: tick tasks on and off
    var hsCount = heroSwitch.querySelector("[data-hs-count]");
    var hsBar = heroSwitch.querySelector("[data-hs-bar]");
    var hsTaskBtns = heroSwitch.querySelectorAll(".hs-task");
    var hsUpdateMeter = function () {
      var done = heroSwitch.querySelectorAll(".hs-task.done").length;
      hsCount.textContent = done;
      hsBar.style.width = (done / hsTaskBtns.length * 100) + "%";
    };
    hsTaskBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        hsStop();
        var on = btn.classList.toggle("done");
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        hsUpdateMeter();
      });
    });

    // Website design: desktop / mobile preview
    var hsBrowser = heroSwitch.querySelector("[data-hs-browser]");
    heroSwitch.querySelectorAll(".hs-dev").forEach(function (btn) {
      btn.addEventListener("click", function () {
        hsStop();
        var mobile = btn.getAttribute("data-device") === "mobile";
        hsBrowser.classList.toggle("is-mobile", mobile);
        heroSwitch.querySelectorAll(".hs-dev").forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
      });
    });

    hsRestartBar();
    hsSchedule();
  }
  /* -----------------------------------------------------------------------
     9. Portfolio carousel (Website Design page)
     ----------------------------------------------------------------------- */
  document.querySelectorAll("[data-pf-carousel]").forEach(function (carousel) {
    var track = carousel.querySelector(".pf-track");
    var slides = track.querySelectorAll(".pf-slide");
    var prev = carousel.querySelector(".pf-prev");
    var next = carousel.querySelector(".pf-next");
    var dotsWrap = carousel.querySelector(".pf-dots");
    if (!slides.length) return;

    var step = function () { return slides[0].getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0); };
    var dots = Array.prototype.map.call(slides, function (slide, i) {
      var dot = document.createElement("button");
      dot.type = "button";
      dot.setAttribute("aria-label", "Show project " + (i + 1));
      dot.addEventListener("click", function () { track.scrollTo({ left: i * step() }); });
      dotsWrap.appendChild(dot);
      return dot;
    });
    var update = function () {
      var index = Math.round(track.scrollLeft / step());
      var max = track.scrollWidth - track.clientWidth - 2;
      dots.forEach(function (d, i) { d.classList.toggle("is-active", i === index); d.setAttribute("aria-current", i === index ? "true" : "false"); });
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max;
    };
    prev.addEventListener("click", function () { track.scrollBy({ left: -step() }); });
    next.addEventListener("click", function () { track.scrollBy({ left: step() }); });
    track.addEventListener("scroll", function () { window.requestAnimationFrame(update); }, { passive: true });
    window.addEventListener("resize", update);
    update();

    // Autoplay: advance every data-pf-interval ms, loop at the end, pause on hover/focus
    var interval = parseInt(carousel.getAttribute("data-pf-interval"), 10);
    if (!interval || prefersReducedMotion || slides.length < 2) return;
    var timer = null;
    var advance = function () {
      if (track.scrollLeft >= track.scrollWidth - track.clientWidth - 2) track.scrollTo({ left: 0 });
      else track.scrollBy({ left: step() });
    };
    var play = function () { clearInterval(timer); timer = setInterval(advance, interval); };
    var pause = function () { clearInterval(timer); };
    carousel.addEventListener("mouseenter", pause);
    carousel.addEventListener("mouseleave", play);
    carousel.addEventListener("focusin", pause);
    carousel.addEventListener("focusout", play);
    carousel.addEventListener("touchstart", pause, { passive: true });
    document.addEventListener("visibilitychange", function () { if (document.hidden) pause(); else play(); });
    play();
  });
})();
