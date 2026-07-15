(function () {
  "use strict";

  var STORAGE_PREFIX = "mindagent.";
  var DEFAULT_API_BASE = "http://localhost:5000";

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
    window.alert(message);
  }

  function request(path, options) {
    if (window.MindAgent && window.MindAgent.request) {
      return window.MindAgent.request(path, options);
    }

    var session = readJson("session", null);
    var controller = new AbortController();
    var timeout = window.setTimeout(function () {
      controller.abort();
    }, 6000);
    var requestOptions = Object.assign({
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

  function makeId(prefix) {
    return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  function now() {
    return new Date().toISOString();
  }

  function seedChats() {
    return [
      {
        id: "local-mongodb-basics",
        title: "MongoDB basics",
        created_at: now(),
        updated_at: now(),
        messages: [
          {
            id: makeId("msg"),
            sender: "agent",
            message: "Hi, I am MindAgent. I can help with study planning, code explanation, summaries, and research notes.",
            timestamp: now()
          },
          {
            id: makeId("msg"),
            sender: "user",
            message: "Explain MongoDB in simple words.",
            timestamp: now()
          },
          {
            id: makeId("msg"),
            sender: "agent",
            message: "MongoDB stores information as flexible documents. It works well for chat history because every message can keep text, sender, time, and chat details together.",
            timestamp: now()
          }
        ]
      },
      {
        id: "local-python-help",
        title: "Python assignment help",
        created_at: now(),
        updated_at: now(),
        messages: [
          {
            id: makeId("msg"),
            sender: "agent",
            message: "Ask me for help with functions, loops, dictionaries, or Flask routes.",
            timestamp: now()
          }
        ]
      },
      {
        id: "local-research-notes",
        title: "Research notes",
        created_at: now(),
        updated_at: now(),
        messages: [
          {
            id: makeId("msg"),
            sender: "agent",
            message: "I can turn long notes into summaries, checklists, and study plans.",
            timestamp: now()
          }
        ]
      }
    ];
  }

  function getChats() {
    var chats = readJson("chats", null);
    if (Array.isArray(chats) && chats.length) {
      return chats;
    }
    chats = seedChats();
    writeJson("chats", chats);
    writeJson("activeChatId", chats[0].id);
    return chats;
  }

  function saveChats(chats) {
    writeJson("chats", chats);
  }

  function getActiveChatId() {
    var params = new URLSearchParams(window.location.search);
    return params.get("chat") || readJson("activeChatId", null);
  }

  function setActiveChatId(chatId) {
    writeJson("activeChatId", chatId);
  }

  function getActiveChat() {
    var chats = getChats();
    var activeId = getActiveChatId();
    var chat = chats.find(function (item) {
      return item.id === activeId;
    });
    return chat || chats[0];
  }

  function createChat(title) {
    var chats = getChats();
    var chat = {
      id: makeId("chat"),
      title: title || "New chat",
      created_at: now(),
      updated_at: now(),
      messages: [
        {
          id: makeId("msg"),
          sender: "agent",
          message: "New chat started. Ask MindAgent anything.",
          timestamp: now()
        }
      ]
    };
    chats.unshift(chat);
    saveChats(chats);
    setActiveChatId(chat.id);
    return chat;
  }

  function deleteChat(chatId) {
    var chats = getChats().filter(function (chat) {
      return chat.id !== chatId;
    });

    if (!chats.length) {
      chats = seedChats();
    }

    saveChats(chats);
    setActiveChatId(chats[0].id);
  }

  function titleFromMessage(message) {
    var clean = message.trim().replace(/\s+/g, " ");
    if (!clean) {
      return "New chat";
    }
    return clean.length > 34 ? clean.slice(0, 34) + "..." : clean;
  }

  function formatRelativeDate(value) {
    var date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return "Recently";
    }

    var today = new Date();
    var diff = today.setHours(0, 0, 0, 0) - new Date(date).setHours(0, 0, 0, 0);
    var days = Math.round(diff / 86400000);

    if (days === 0) {
      return "Updated today";
    }
    if (days === 1) {
      return "Yesterday";
    }
    if (days < 7) {
      return days + " days ago";
    }
    return date.toLocaleDateString();
  }

  function createMessageElement(message) {
    var row = document.createElement("article");
    row.className = "message-row " + (message.sender === "user" ? "user-row" : "agent-row");

    if (message.sender !== "user") {
      var avatar = document.createElement("div");
      avatar.className = "avatar";
      avatar.textContent = "M";
      row.appendChild(avatar);
    }

    var bubble = document.createElement("div");
    bubble.className = "message-bubble " + (message.sender === "user" ? "user-bubble" : "agent-bubble");

    var paragraph = document.createElement("p");
    paragraph.textContent = message.message;
    bubble.appendChild(paragraph);
    row.appendChild(bubble);

    return row;
  }

  function renderMessages() {
    var stream = document.querySelector(".chat-stream");
    if (!stream) {
      return;
    }

    var chat = getActiveChat();
    setActiveChatId(chat.id);
    stream.innerHTML = "";
    chat.messages.forEach(function (message) {
      stream.appendChild(createMessageElement(message));
    });
    stream.scrollTop = stream.scrollHeight;
  }

  function updateMemoryPanel() {
    var panel = document.querySelector(".memory-panel");
    if (!panel) {
      return;
    }

    var preferences = readJson("preferences", {
      response_style: "Step-by-step",
      main_focus: "Study support"
    });

    var items = panel.querySelectorAll(".memory-item strong");
    if (items[0]) {
      items[0].textContent = preferences.response_style || "Step-by-step";
    }
    if (items[2]) {
      items[2].textContent = preferences.main_focus || "Study support";
    }
  }

  function getFallbackReply(message) {
    var text = message.toLowerCase();

    if (text.includes("mongodb") || text.includes("database")) {
      return "MongoDB is a document database. For this project, use it to store users, chats, messages, and agent memory in separate collections.";
    }

    if (text.includes("python") || text.includes("flask")) {
      return "For the Python backend, keep MongoDB connection code in database.py, route functions in routes/, and main logic in services/.";
    }

    if (text.includes("openapi") || text.includes("api")) {
      return "Your OpenAPI file documents the planned endpoints. It helps the frontend and backend follow the same request and response structure.";
    }

    if (text.includes("schema")) {
      return "Schemas should validate incoming JSON and format outgoing JSON. In this project, Marshmallow is the best match for the schema files.";
    }

    return "I saved your message locally. When the Python backend is running, this chat will send requests to /api/chat/send.";
  }

  function addMessage(chat, sender, message) {
    chat.messages.push({
      id: makeId("msg"),
      sender: sender,
      message: message,
      timestamp: now()
    });
    chat.updated_at = now();

    if (sender === "user" && (!chat.title || chat.title === "New chat")) {
      chat.title = titleFromMessage(message);
    }
  }

  function saveChat(chat) {
    var chats = getChats();
    var index = chats.findIndex(function (item) {
      return item.id === chat.id;
    });

    if (index >= 0) {
      chats[index] = chat;
    } else {
      chats.unshift(chat);
    }

    saveChats(chats);
    setActiveChatId(chat.id);
  }

  function sendMessage(message) {
    var chat = getActiveChat();
    addMessage(chat, "user", message);
    saveChat(chat);
    renderMessages();

    var typing = {
      id: "typing",
      sender: "agent",
      message: "MindAgent is thinking...",
      timestamp: now()
    };
    chat.messages.push(typing);
    renderMessages();

    request("/api/chat/send", {
      method: "POST",
      body: JSON.stringify({
        chat_id: chat.id,
        message: message
      })
    })
      .then(function (body) {
        chat.messages = chat.messages.filter(function (item) {
          return item.id !== "typing";
        });
        addMessage(chat, "agent", body.reply || "I received your message.");
        saveChat(chat);
        renderMessages();
      })
      .catch(function () {
        window.setTimeout(function () {
          chat.messages = chat.messages.filter(function (item) {
            return item.id !== "typing";
          });
          addMessage(chat, "agent", getFallbackReply(message));
          saveChat(chat);
          renderMessages();
        }, 450);
      });
  }

  function initComposer() {
    var form = document.querySelector(".composer");
    var input = document.getElementById("message");
    if (!form || !input) {
      return;
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var message = input.value.trim();
      if (!message) {
        notify("Type a message before sending.", "error");
        return;
      }
      input.value = "";
      sendMessage(message);
    });

    input.addEventListener("keydown", function (event) {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        form.requestSubmit();
      }
    });
  }

  function initNewChatLinks() {
    document.querySelectorAll(".new-chat-button, .app-topbar .primary-button").forEach(function (link) {
      if (!link.textContent.toLowerCase().includes("new chat")) {
        return;
      }

      link.addEventListener("click", function (event) {
        event.preventDefault();
        var chat = createChat();
        if (document.querySelector(".chat-stream")) {
          renderMessages();
          notify("New chat started.", "success");
          return;
        }
        window.location.href = "dashboard.html?chat=" + encodeURIComponent(chat.id);
      });
    });
  }

  function renderHistory() {
    var list = document.querySelector(".history-list");
    if (!list) {
      return;
    }

    var chats = getChats();
    list.innerHTML = "";

    chats.forEach(function (chat) {
      var row = document.createElement("article");
      row.className = "history-row";

      var summary = document.createElement("div");
      var title = document.createElement("h2");
      var preview = document.createElement("p");
      var lastMessage = chat.messages[chat.messages.length - 1];

      title.textContent = chat.title || "New chat";
      preview.textContent = lastMessage ? lastMessage.message : "No messages yet.";
      summary.append(title, preview);

      var actions = document.createElement("div");
      actions.style.display = "flex";
      actions.style.alignItems = "center";
      actions.style.gap = "10px";
      actions.style.flexWrap = "wrap";
      actions.style.justifyContent = "flex-end";

      var date = document.createElement("span");
      date.textContent = formatRelativeDate(chat.updated_at);

      var open = document.createElement("a");
      open.className = "secondary-button compact-button";
      open.href = "dashboard.html?chat=" + encodeURIComponent(chat.id);
      open.textContent = "Open";

      var remove = document.createElement("button");
      remove.className = "ghost-button compact-button";
      remove.type = "button";
      remove.textContent = "Delete";
      remove.addEventListener("click", function () {
        deleteChat(chat.id);
        renderHistory();
        notify("Chat deleted locally.", "success");
      });

      actions.append(date, open, remove);
      row.append(summary, actions);
      list.appendChild(row);
    });
  }

  function initDashboard() {
    if (!document.querySelector(".chat-stream")) {
      return;
    }
    renderMessages();
    updateMemoryPanel();
    initComposer();
  }

  document.addEventListener("DOMContentLoaded", function () {
    initNewChatLinks();
    initDashboard();
    renderHistory();
  });
})();
