(function () {
  "use strict";

  var APP_NAME = "MindAgent";
  var STORAGE_PREFIX = "mindagent.";
  var DEFAULT_API_BASE = "http://localhost:5000";
  var BACKGROUND_OPTIONS = {
    midnight: "#08111f",
    charcoal: "#111827",
    indigo: "#151334",
    emerald: "#071f1a"
  };

  var app = window.MindAgent || {};

  function storageKey(key) {
    return STORAGE_PREFIX + key;
  }

  function readJson(key, fallback) {
    try {
      var raw = window.localStorage.getItem(storageKey(key));
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    window.localStorage.setItem(storageKey(key), JSON.stringify(value));
  }

  function remove(key) {
    window.localStorage.removeItem(storageKey(key));
  }

  function getApiBase() {
    return window.localStorage.getItem(storageKey("apiBase")) || DEFAULT_API_BASE;
  }

  function getSession() {
    return readJson("session", null);
  }

  function setSession(session) {
    writeJson("session", session);
  }

  function clearSession() {
    remove("session");
  }

  function getAppearance() {
    return readJson("appearance", {
      backgroundChoice: "midnight",
      customBackground: BACKGROUND_OPTIONS.midnight
    });
  }

  function resolveBackground(appearance) {
    var settings = appearance || getAppearance();
    if (settings.backgroundChoice === "custom" && settings.customBackground) {
      return settings.customBackground;
    }
    return BACKGROUND_OPTIONS[settings.backgroundChoice] || BACKGROUND_OPTIONS.midnight;
  }

  function applyBackgroundPreference(appearance) {
    var background = resolveBackground(appearance);
    document.documentElement.style.setProperty("--app-bg", background);
    document.documentElement.style.setProperty("--paper", background);
    return background;
  }

  function getCurrentPage() {
    var path = window.location.pathname.split("/").pop();
    return path || "index.html";
  }

  function setActiveLinks() {
    var current = getCurrentPage();
    document.querySelectorAll(".site-nav a, .side-nav a").forEach(function (link) {
      var target = link.getAttribute("href");
      if (!target) {
        return;
      }
      link.classList.toggle("active", target.split("?")[0] === current);
    });
  }

  function ensureToastStyles() {
    if (document.getElementById("mindagent-toast-styles")) {
      return;
    }

    var style = document.createElement("style");
    style.id = "mindagent-toast-styles";
    style.textContent = [
      ".mindagent-toast-wrap{position:fixed;right:18px;bottom:18px;z-index:9999;display:grid;gap:10px;max-width:min(360px,calc(100vw - 36px));}",
      ".mindagent-toast{padding:13px 15px;border-radius:8px;color:#fff;background:#132237;box-shadow:0 18px 45px rgba(6,17,31,.24);font:700 14px/1.35 Inter,Poppins,Arial,sans-serif;}",
      ".mindagent-toast.success{background:#0f766e;}",
      ".mindagent-toast.error{background:#b42318;}",
      ".mindagent-toast.info{background:#2563eb;}"
    ].join("");
    document.head.appendChild(style);
  }

  function notify(message, type) {
    ensureToastStyles();

    var wrap = document.querySelector(".mindagent-toast-wrap");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.className = "mindagent-toast-wrap";
      document.body.appendChild(wrap);
    }

    var toast = document.createElement("div");
    toast.className = "mindagent-toast " + (type || "info");
    toast.setAttribute("role", "status");
    toast.textContent = message;
    wrap.appendChild(toast);

    window.setTimeout(function () {
      toast.remove();
      if (!wrap.children.length) {
        wrap.remove();
      }
    }, 3200);
  }

  function request(path, options) {
    var session = getSession();
    var controller = new AbortController();
    var timeout = window.setTimeout(function () {
      controller.abort();
    }, 6000);

    var requestOptions = Object.assign({
      method: "GET",
      headers: {
        "Content-Type": "application/json"
      },
      signal: controller.signal
    }, options || {});

    if (session && session.token) {
      requestOptions.headers.Authorization = "Bearer " + session.token;
    }

    return window.fetch(getApiBase() + path, requestOptions)
      .then(function (response) {
        return response.text().then(function (text) {
          var body = text ? JSON.parse(text) : {};
          if (!response.ok) {
            throw new Error(body.error || body.message || "Request failed");
          }
          return body;
        });
      })
      .finally(function () {
        window.clearTimeout(timeout);
      });
  }

  function enhanceExternalLinks() {
    document.querySelectorAll("a[href^='http']").forEach(function (link) {
      link.setAttribute("target", "_blank");
      link.setAttribute("rel", "noreferrer");
    });
  }

  function updateHeaderForSession() {
    var session = getSession();
    var actions = document.querySelector(".header-actions");
    if (!actions || !session || !session.user) {
      return;
    }

    actions.innerHTML = "";

    var dashboardLink = document.createElement("a");
    dashboardLink.className = "primary-button";
    dashboardLink.href = "dashboard.html";
    dashboardLink.textContent = "Open dashboard";

    var logoutLink = document.createElement("a");
    logoutLink.className = "ghost-button";
    logoutLink.href = "login.html";
    logoutLink.textContent = "Log out";
    logoutLink.addEventListener("click", function (event) {
      event.preventDefault();
      clearSession();
      notify("Logged out locally.", "success");
      window.location.href = "login.html";
    });

    actions.append(dashboardLink, logoutLink);
  }

  app.APP_NAME = APP_NAME;
  app.storageKey = app.storageKey || storageKey;
  app.readJson = app.readJson || readJson;
  app.writeJson = app.writeJson || writeJson;
  app.remove = app.remove || remove;
  app.getApiBase = app.getApiBase || getApiBase;
  app.getSession = app.getSession || getSession;
  app.setSession = app.setSession || setSession;
  app.clearSession = app.clearSession || clearSession;
  app.backgroundOptions = app.backgroundOptions || BACKGROUND_OPTIONS;
  app.getAppearance = app.getAppearance || getAppearance;
  app.resolveBackground = app.resolveBackground || resolveBackground;
  app.applyBackgroundPreference = app.applyBackgroundPreference || applyBackgroundPreference;
  app.request = app.request || request;
  app.notify = app.notify || notify;
  window.MindAgent = app;

  applyBackgroundPreference();

  document.addEventListener("DOMContentLoaded", function () {
    applyBackgroundPreference();
    setActiveLinks();
    enhanceExternalLinks();
    updateHeaderForSession();
  });
})();
