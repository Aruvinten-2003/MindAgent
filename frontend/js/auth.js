(function () {
  "use strict";

  var STORAGE_PREFIX = "mindagent.";
  var DEFAULT_API_BASE = "http://localhost:5000";
  var BACKGROUND_OPTIONS = {
    midnight: "#08111f",
    charcoal: "#111827",
    indigo: "#151334",
    emerald: "#071f1a"
  };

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

  function getApiBase() {
    return window.localStorage.getItem(storageKey("apiBase")) || DEFAULT_API_BASE;
  }

  function notify(message, type) {
    if (window.MindAgent && window.MindAgent.notify) {
      window.MindAgent.notify(message, type);
      return;
    }

    if (!document.getElementById("mindagent-auth-toast-styles")) {
      var style = document.createElement("style");
      style.id = "mindagent-auth-toast-styles";
      style.textContent = [
        ".mindagent-toast-wrap{position:fixed;right:18px;bottom:18px;z-index:9999;display:grid;gap:10px;max-width:min(360px,calc(100vw - 36px));}",
        ".mindagent-toast{padding:13px 15px;border-radius:8px;color:#fff;background:#132237;box-shadow:0 18px 45px rgba(6,17,31,.24);font:700 14px/1.35 Inter,Poppins,Arial,sans-serif;}",
        ".mindagent-toast.success{background:#0f766e;}",
        ".mindagent-toast.error{background:#b42318;}",
        ".mindagent-toast.info{background:#2563eb;}"
      ].join("");
      document.head.appendChild(style);
    }

    var wrap = document.querySelector(".mindagent-toast-wrap");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.className = "mindagent-toast-wrap";
      document.body.appendChild(wrap);
    }

    var toast = document.createElement("div");
    toast.className = "mindagent-toast " + (type || "info");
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
    if (window.MindAgent && window.MindAgent.request) {
      return window.MindAgent.request(path, options);
    }

    var controller = new AbortController();
    var timeout = window.setTimeout(function () {
      controller.abort();
    }, 6000);

    return window.fetch(getApiBase() + path, Object.assign({
      headers: {
        "Content-Type": "application/json"
      },
      signal: controller.signal
    }, options || {}))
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

  function setButtonLoading(button, isLoading, label) {
    if (!button) {
      return;
    }

    if (isLoading) {
      button.dataset.originalText = button.textContent;
      button.textContent = label || "Working...";
      button.disabled = true;
      button.style.opacity = "0.72";
      return;
    }

    button.textContent = button.dataset.originalText || button.textContent;
    button.disabled = false;
    button.style.opacity = "";
  }

  function makeDemoToken(email) {
    return "demo-token-" + btoa(email + ":" + Date.now()).replace(/=+$/g, "");
  }

  function saveSession(payload, fallbackUser) {
    var user = payload.user || fallbackUser;
    var session = {
      token: payload.token || makeDemoToken(user.email),
      user: {
        id: user.id || user._id || "local-user",
        username: user.username || user.email.split("@")[0],
        email: user.email,
        role: user.role || "user"
      },
      savedAt: new Date().toISOString()
    };

    writeJson("session", session);
    writeJson("profile", session.user);
    return session;
  }

  function getFormData(form) {
    var data = new FormData(form);
    var payload = {};
    data.forEach(function (value, key) {
      payload[key] = String(value).trim();
    });
    return payload;
  }

  function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function resolveBackground(appearance) {
    if (window.MindAgent && window.MindAgent.resolveBackground) {
      return window.MindAgent.resolveBackground(appearance);
    }

    if (appearance.backgroundChoice === "custom" && appearance.customBackground) {
      return appearance.customBackground;
    }

    return BACKGROUND_OPTIONS[appearance.backgroundChoice] || BACKGROUND_OPTIONS.midnight;
  }

  function applyBackgroundPreference(appearance) {
    if (window.MindAgent && window.MindAgent.applyBackgroundPreference) {
      return window.MindAgent.applyBackgroundPreference(appearance);
    }

    var background = resolveBackground(appearance || readJson("appearance", {
      backgroundChoice: "midnight",
      customBackground: BACKGROUND_OPTIONS.midnight
    }));

    document.documentElement.style.setProperty("--app-bg", background);
    document.documentElement.style.setProperty("--paper", background);
    return background;
  }

  function updateAppearancePreview(appearance) {
    var backgroundChoice = document.getElementById("background-choice");
    var customBackground = document.getElementById("custom-background");
    var customBackgroundValue = document.getElementById("custom-background-value");
    var preview = document.querySelector(".theme-preview");
    var settings = appearance || readJson("appearance", {
      backgroundChoice: "midnight",
      customBackground: BACKGROUND_OPTIONS.midnight
    });
    var background = applyBackgroundPreference(settings);

    if (backgroundChoice) {
      backgroundChoice.value = settings.backgroundChoice || "midnight";
    }

    if (customBackground) {
      customBackground.value = settings.customBackground || background;
    }

    if (customBackgroundValue) {
      customBackgroundValue.textContent = (settings.customBackground || background).toUpperCase();
    }

    if (preview) {
      preview.style.background = background;
    }
  }

  function handleLogin(form) {
    var button = form.querySelector("button[type='submit']");
    var payload = getFormData(form);

    if (!validateEmail(payload.email || "")) {
      notify("Please enter a valid email address.", "error");
      return;
    }

    if (!payload.password) {
      notify("Password is required.", "error");
      return;
    }

    setButtonLoading(button, true, "Logging in...");

    request("/api/login", {
      method: "POST",
      body: JSON.stringify({
        email: payload.email,
        password: payload.password
      })
    })
      .then(function (body) {
        saveSession(body, {
          email: payload.email,
          username: payload.email.split("@")[0]
        });
        notify("Logged in successfully.", "success");
        window.location.href = "dashboard.html";
      })
      .catch(function () {
        saveSession({}, {
          email: payload.email,
          username: payload.email.split("@")[0]
        });
        notify("Backend not running, using local demo login.", "info");
        window.setTimeout(function () {
          window.location.href = "dashboard.html";
        }, 700);
      })
      .finally(function () {
        setButtonLoading(button, false);
      });
  }

  function handleRegister(form) {
    var button = form.querySelector("button[type='submit']");
    var payload = getFormData(form);

    if (!payload.username || payload.username.length < 3) {
      notify("Username must be at least 3 characters.", "error");
      return;
    }

    if (!validateEmail(payload.email || "")) {
      notify("Please enter a valid email address.", "error");
      return;
    }

    if (!payload.password || payload.password.length < 8) {
      notify("Password must be at least 8 characters.", "error");
      return;
    }

    setButtonLoading(button, true, "Creating...");

    request("/api/register", {
      method: "POST",
      body: JSON.stringify({
        username: payload.username,
        email: payload.email,
        password: payload.password
      })
    })
      .then(function (body) {
        saveSession(body, {
          email: payload.email,
          username: payload.username
        });
        notify("Account created successfully.", "success");
        window.location.href = "dashboard.html";
      })
      .catch(function () {
        saveSession({}, {
          email: payload.email,
          username: payload.username
        });
        notify("Backend not running, account saved locally for demo.", "info");
        window.setTimeout(function () {
          window.location.href = "dashboard.html";
        }, 700);
      })
      .finally(function () {
        setButtonLoading(button, false);
      });
  }

  function initAuthForms() {
    var form = document.querySelector(".auth-form");
    if (!form) {
      return;
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (document.getElementById("username")) {
        handleRegister(form);
      } else {
        handleLogin(form);
      }
    });
  }

  function loadSettings() {
    var profile = readJson("profile", {
      username: "aruvin",
      email: "user@example.com"
    });
    var preferences = readJson("preferences", {
      response_style: "Step-by-step",
      main_focus: "Study support"
    });
    var appearance = readJson("appearance", {
      backgroundChoice: "midnight",
      customBackground: BACKGROUND_OPTIONS.midnight
    });

    var nameInput = document.getElementById("profile-name");
    var emailInput = document.getElementById("profile-email");
    var styleSelect = document.getElementById("style");
    var focusSelect = document.getElementById("focus");

    if (nameInput) {
      nameInput.value = profile.username || "";
    }
    if (emailInput) {
      emailInput.value = profile.email || "";
    }
    if (styleSelect) {
      styleSelect.value = preferences.response_style || "Step-by-step";
    }
    if (focusSelect) {
      focusSelect.value = preferences.main_focus || "Study support";
    }

    updateAppearancePreview(appearance);
  }

  function initSettingsForms() {
    var panels = Array.from(document.querySelectorAll(".settings-panel"));
    if (!panels.length) {
      return;
    }

    loadSettings();

    panels.forEach(function (panel) {
      if (panel.tagName !== "FORM") {
        return;
      }

      panel.addEventListener("submit", function (event) {
        event.preventDefault();

        if (panel.querySelector("#profile-name")) {
          var profile = {
            username: document.getElementById("profile-name").value.trim(),
            email: document.getElementById("profile-email").value.trim(),
            role: "user"
          };
          writeJson("profile", profile);
          notify("Profile saved locally.", "success");
          return;
        }

        if (panel.querySelector("#background-choice")) {
          var appearance = {
            backgroundChoice: document.getElementById("background-choice").value,
            customBackground: document.getElementById("custom-background").value
          };
          writeJson("appearance", appearance);
          updateAppearancePreview(appearance);
          notify("Background colour saved.", "success");
          return;
        }

        var preferences = {
          response_style: document.getElementById("style").value,
          main_focus: document.getElementById("focus").value
        };
        writeJson("preferences", preferences);
        notify("AI preferences saved locally.", "success");
      });
    });

    var backgroundChoice = document.getElementById("background-choice");
    var customBackground = document.getElementById("custom-background");

    if (backgroundChoice) {
      backgroundChoice.addEventListener("change", function () {
        var appearance = {
          backgroundChoice: backgroundChoice.value,
          customBackground: customBackground ? customBackground.value : BACKGROUND_OPTIONS.midnight
        };
        updateAppearancePreview(appearance);
      });
    }

    if (customBackground) {
      customBackground.addEventListener("input", function () {
        var appearance = {
          backgroundChoice: backgroundChoice ? backgroundChoice.value : "custom",
          customBackground: customBackground.value
        };
        if (appearance.backgroundChoice !== "custom" && backgroundChoice) {
          backgroundChoice.value = "custom";
          appearance.backgroundChoice = "custom";
        }
        updateAppearancePreview(appearance);
      });
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    applyBackgroundPreference(readJson("appearance", {
      backgroundChoice: "midnight",
      customBackground: BACKGROUND_OPTIONS.midnight
    }));
    initAuthForms();
    initSettingsForms();
  });
})();
