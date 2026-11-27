(function () {
  "use strict";

  var STORAGE_KEY = "blockhaven-saved-events";

  function hidePreloader() {
    var preloader = document.getElementById("js-preloader");
    if (preloader) preloader.classList.add("loaded");
  }

  if (document.readyState === "complete") hidePreloader();
  else window.addEventListener("load", hidePreloader);
  window.setTimeout(hidePreloader, 2500);

  var trigger = document.querySelector(".menu-trigger");
  var nav = document.querySelector("#site-nav");

  function closeMenu() {
    if (!trigger || !nav) return;
    trigger.classList.remove("active");
    trigger.setAttribute("aria-expanded", "false");
    if (window.innerWidth < 992) nav.style.display = "none";
  }

  if (trigger && nav) {
    trigger.addEventListener("click", function () {
      var open = trigger.classList.toggle("active");
      trigger.setAttribute("aria-expanded", open ? "true" : "false");
      nav.style.display = open ? "block" : "none";
    });

    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        if (window.innerWidth < 992) closeMenu();
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeMenu();
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth >= 992) nav.style.display = "";
    });
  }

  var activeMode = "all";

  function matchingItems() {
    var input = document.getElementById("searchText");
    var query = input ? input.value.trim().toLowerCase() : "";
    var items = document.querySelectorAll("[data-filter-item]");
    var shown = 0;

    items.forEach(function (item) {
      var text = (item.getAttribute("data-filter-text") || "").toLowerCase();
      var mode = item.getAttribute("data-mode") || "";
      var modeOk = activeMode === "all" || mode === activeMode;
      var textOk = !query || text.indexOf(query) !== -1;
      var visible = modeOk && textOk;
      item.hidden = !visible;
      if (visible) shown += 1;
    });

    var empty = document.getElementById("filter-empty");
    var count = document.getElementById("filter-count");
    if (empty) empty.hidden = items.length === 0 || shown !== 0;
    if (count && items.length) {
      count.textContent = shown + (shown === 1 ? " world matches." : " worlds match.");
    }
  }

  function setMode(mode) {
    activeMode = mode || "all";
    document.querySelectorAll(".mode-link").forEach(function (link) {
      var on = (link.getAttribute("data-mode") || "all") === activeMode;
      link.classList.toggle("active", on);
      if (on) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
    matchingItems();
  }

  var params = new URLSearchParams(window.location.search);
  var searchInput = document.getElementById("searchText");
  if (params.get("q") && searchInput) searchInput.value = params.get("q");
  if (document.querySelector("[data-filter-item]")) setMode(params.get("mode") || "all");

  document.querySelectorAll(".mode-link").forEach(function (link) {
    link.addEventListener("click", function (event) {
      if (!document.querySelector("[data-filter-item]")) return;
      event.preventDefault();
      setMode(link.getAttribute("data-mode") || "all");
      var url = new URL(window.location.href);
      if (activeMode === "all") url.searchParams.delete("mode");
      else url.searchParams.set("mode", activeMode);
      window.history.replaceState({}, "", url);
    });
  });

  var searchForm = document.getElementById("search");
  if (searchForm) {
    searchForm.addEventListener("submit", function (event) {
      if (!document.querySelector("[data-filter-item]")) return;
      event.preventDefault();
      matchingItems();
      var url = new URL(window.location.href);
      var query = searchInput ? searchInput.value.trim() : "";
      if (query) url.searchParams.set("q", query);
      else url.searchParams.delete("q");
      window.history.replaceState({}, "", url);
    });
  }

  if (searchInput && document.querySelector("[data-filter-item]")) {
    searchInput.addEventListener("input", matchingItems);
  }

  function fallbackCopy(value) {
    var field = document.createElement("textarea");
    field.value = value;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.left = "-999px";
    document.body.appendChild(field);
    field.select();
    document.execCommand("copy");
    document.body.removeChild(field);
  }

  document.querySelectorAll("[data-copy]").forEach(function (button) {
    var original = button.textContent;
    button.addEventListener("click", function () {
      var value = button.getAttribute("data-copy") || "";
      var finish = function () {
        button.textContent = "Copied";
        button.classList.add("copied");
        window.setTimeout(function () {
          button.textContent = original;
          button.classList.remove("copied");
        }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(finish).catch(function () {
          fallbackCopy(value);
          finish();
        });
      } else {
        fallbackCopy(value);
        finish();
      }
    });
  });

  function readSaved() {
    try {
      var parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  function writeSaved(items) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }

  function renderSaved() {
    var list = document.getElementById("saved-list");
    var empty = document.getElementById("saved-empty");
    if (!list || !empty) return;
    var items = readSaved();
    list.replaceChildren();
    items.forEach(function (item) {
      var li = document.createElement("li");
      var link = document.createElement("a");
      link.href = "events.html#" + item.id;
      link.textContent = item.label;
      li.appendChild(link);
      list.appendChild(li);
    });
    empty.hidden = items.length > 0;
    list.hidden = items.length === 0;
  }

  function paintSaveButton(button) {
    var id = button.getAttribute("data-save");
    var saved = readSaved().some(function (item) { return item.id === id; });
    button.setAttribute("aria-pressed", saved ? "true" : "false");
    button.textContent = saved ? "Saved on this browser" : "Save event";
  }

  document.querySelectorAll("[data-save]").forEach(function (button) {
    paintSaveButton(button);
    button.addEventListener("click", function () {
      var id = button.getAttribute("data-save");
      var label = button.getAttribute("data-save-label") || id;
      var items = readSaved().filter(function (item) { return item.id !== id; });
      var already = items.length !== readSaved().length;
      if (!already) items.push({ id: id, label: label });
      writeSaved(items);
      paintSaveButton(button);
      renderSaved();
    });
  });

  renderSaved();

  var joinForm = document.getElementById("join-form");
  if (joinForm) {
    var note = document.getElementById("join-note");
    if (params.get("event") && note && !note.value) {
      note.value = "Please hold a spot for me at " + params.get("event") + ".";
    }

    joinForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var name = document.getElementById("join-name");
      var ign = document.getElementById("join-ign");
      var nameError = document.getElementById("name-error");
      var ignError = document.getElementById("ign-error");
      var result = document.getElementById("join-result");
      var valid = true;

      nameError.hidden = true;
      ignError.hidden = true;

      if (!name.value.trim() || name.value.trim().length < 2) {
        nameError.textContent = "Add the name you want stewards to use.";
        nameError.hidden = false;
        valid = false;
      }

      if (!/^[A-Za-z0-9_]{3,16}$/.test(ign.value.trim())) {
        ignError.textContent = "Use 3 to 16 letters, numbers, or underscores.";
        ignError.hidden = false;
        valid = false;
      }

      if (!valid) return;

      result.hidden = false;
      result.textContent = "Thanks, " + name.value.trim() + ". This demo keeps your note on the page only. A real signup form should send " + ign.value.trim() + " to the stewards.";
      joinForm.reset();
      if (params.get("event")) note.value = "Please hold a spot for me at " + params.get("event") + ".";
    });
  }
})();
