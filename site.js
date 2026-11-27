// Bubanya site — Dungeon RPG. Вся интерактивность, без зависимостей.

(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- полоса прокрутки + шапка ---------- */

  var progressBar = document.getElementById("progress-bar");
  var header = document.querySelector(".header");
  var scrollFrame = 0;

  function onScroll() {
    scrollFrame = 0;
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    if (progressBar) {
      progressBar.style.transform = "scaleX(" + progress.toFixed(4) + ")";
    }
    if (header) {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    }
  }

  function scheduleScroll() {
    if (scrollFrame === 0) {
      scrollFrame = window.requestAnimationFrame(onScroll);
    }
  }

  window.addEventListener("scroll", scheduleScroll, { passive: true });
  window.addEventListener("resize", scheduleScroll);
  onScroll();

  /* ---------- мобильное меню ---------- */

  var menuButton = document.getElementById("menu-button");
  var mobileMenu = document.getElementById("mobile-menu");

  function setMenu(open) {
    if (!menuButton || !mobileMenu) return;
    mobileMenu.hidden = !open;
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
  }

  if (menuButton && mobileMenu) {
    menuButton.addEventListener("click", function () {
      setMenu(mobileMenu.hidden);
    });
    mobileMenu.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        setMenu(false);
      });
    });
  }

  /* ---------- платформа: определяем и расставляем кнопки ---------- */

  function detectPlatform() {
    var ua = navigator.userAgent.toLowerCase();
    var platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || "";
    platform = platform.toLowerCase();
    if (/android|iphone|ipad|ipod|mobile/.test(ua)) return "mobile";
    if (/cros|chrome os/.test(ua)) return "unknown";
    if (/win/.test(platform) || /windows nt/.test(ua)) return "windows";
    if (/mac/.test(platform) || /macintosh|mac os x/.test(ua)) return "macos";
    if (/linux|x11/.test(platform) || /linux/.test(ua)) return "linux";
    return "unknown";
  }

  var platform = detectPlatform();
  document.body.dataset.platform = platform;

  // На Windows предпочитаемая кнопка идёт первой — и в hero, и в сундуке.
  // Снимаем класс «прозрачной» версии у предпочитаемой, иначе каскад
  // перекрывает фон и кнопка выглядит «не отрисованной».
  function prioritize(box, os) {
    if (!box) return;
    var preferred = box.querySelector('[data-os="' + os + '"]');
    if (!preferred) return;
    box.insertBefore(preferred, box.firstChild);
    box.querySelectorAll("[data-os]").forEach(function (other) {
      if (other === preferred) {
        other.classList.add("primary");
      } else {
        other.classList.remove("primary");
      }
    });
  }

  if (platform === "windows") {
    prioritize(document.getElementById("hero-actions"), "windows");
    prioritize(document.getElementById("loot-list"), "windows");
  }

  /* ---------- карусель скриншотов (алтарь) ---------- */

  var slides = Array.prototype.slice.call(document.querySelectorAll(".preview-slide"));
  var dotsBox = document.getElementById("preview-dots");
  var caption = document.getElementById("preview-caption");
  var counter = document.getElementById("preview-count");
  var previewFrame = document.getElementById("preview-frame");
  var previewScreen = document.getElementById("preview-screen");

  var CAPTIONS = ["Библиотека", "Версии", "Обзор", "Загрузки", "Аккаунты", "Настройки"];
  var active = 0;
  var timer = 0;
  var paused = false;
  var started = false;

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function showSlide(index) {
    var previous = active;
    var next = (index + slides.length) % slides.length;

    if (started && next === previous) {
      return;
    }

    var isBack = started && next === (previous - 1 + slides.length) % slides.length;
    if (previewScreen) {
      previewScreen.classList.toggle("is-prev", isBack);
    }

    slides.forEach(function (slide, i) {
      slide.classList.remove("is-active", "is-leaving");
      if (i === next) {
        slide.classList.add("is-active");
        slide.removeAttribute("aria-hidden");
      } else {
        slide.setAttribute("aria-hidden", "true");
      }
    });

    if (started && previous !== next && slides[previous]) {
      var leaving = slides[previous];
      leaving.classList.add("is-leaving");
      window.setTimeout(function () {
        leaving.classList.remove("is-leaving");
      }, 650);
    }

    started = true;
    active = next;

    if (dotsBox) {
      dotsBox.querySelectorAll(".preview-dot").forEach(function (dot, i) {
        dot.classList.toggle("is-active", i === active);
        dot.setAttribute("aria-pressed", String(i === active));
      });
    }
    if (caption && CAPTIONS[active]) {
      caption.textContent = CAPTIONS[active];
    }
    if (counter) {
      counter.textContent = pad(active + 1) + " / " + pad(slides.length);
    }
  }

  if (slides.length > 0 && dotsBox) {
    slides.forEach(function (_, index) {
      var dot = document.createElement("button");
      dot.className = "preview-dot";
      dot.type = "button";
      dot.setAttribute("aria-label", "Показать кадр: " + (CAPTIONS[index] || index + 1));
      dot.addEventListener("click", function () {
        showSlide(index);
        restartTimer();
      });
      dotsBox.appendChild(dot);
    });

    if (!reduceMotion) {
      var PREVIEW_INTERVAL = 4200;
      var restartTimer = function () {
        window.clearInterval(timer);
        timer = window.setInterval(function () {
          if (!paused) {
            showSlide(active + 1);
          }
        }, PREVIEW_INTERVAL);
      };
      restartTimer();

      if (previewFrame) {
        previewFrame.addEventListener("mouseenter", function () { paused = true; });
        previewFrame.addEventListener("mouseleave", function () { paused = false; });
        previewFrame.addEventListener("focusin", function () { paused = true; });
        previewFrame.addEventListener("focusout", function () { paused = false; });
      }
    }

    showSlide(0);
  }

  /* ---------- терминал: Linux / Windows ---------- */

  var LINUX_BLOCK = {
    name: "bash / bubanya",
    body:
      '<p class="terminal-comment"># выдай права и запусти</p>' +
      '<p class="terminal-line"><span class="terminal-prompt">$</span> chmod +x Bubanya-linux-x86_64.AppImage</p>' +
      '<p class="terminal-line"><span class="terminal-prompt">$</span> ./Bubanya-linux-x86_64.AppImage<span class="terminal-caret" aria-hidden="true"></span></p>',
    foot: "AppImage — портативный файл: ничего не устанавливается в систему.",
    copy: "chmod +x Bubanya-linux-x86_64.AppImage\n./Bubanya-linux-x86_64.AppImage"
  };

  var WINDOWS_BLOCK = {
    name: "powershell / bubanya",
    body:
      '<p class="terminal-comment"># запусти установщик</p>' +
      '<p class="terminal-line"><span class="terminal-prompt">PS&gt;</span> .\\Bubanya-windows-x64-setup.exe<span class="terminal-caret" aria-hidden="true"></span></p>',
    foot: "Установщик NSIS. SmartScreen может предупредить — сборка не подписана.",
    copy: ".\\Bubanya-windows-x64-setup.exe"
  };

  var terminalName = document.getElementById("terminal-name");
  var terminalBody = document.getElementById("terminal-body");
  var terminalFoot = document.getElementById("terminal-foot");
  var copyButton = document.getElementById("copy-button");
  var copyLabel = document.getElementById("copy-label");
  var currentShell = "linux";

  function renderShell(shell) {
    var block = shell === "windows" ? WINDOWS_BLOCK : LINUX_BLOCK;
    currentShell = shell;
    if (terminalName) {
      terminalName.textContent = block.name;
    }
    if (terminalBody) {
      terminalBody.innerHTML = block.body;
    }
    if (terminalFoot) {
      terminalFoot.textContent = block.foot;
    }
  }

  document.querySelectorAll(".terminal-toggle-btn").forEach(function (button) {
    button.addEventListener("click", function () {
      document.querySelectorAll(".terminal-toggle-btn").forEach(function (other) {
        other.classList.toggle("is-active", other === button);
      });
      renderShell(button.dataset.shell);
      resetCopy();
    });
  });

  if (platform === "windows") {
    var windowsToggle = document.querySelector('.terminal-toggle-btn[data-shell="windows"]');
    if (windowsToggle) {
      windowsToggle.click();
    }
  }

  function resetCopy() {
    if (copyButton && copyLabel) {
      copyButton.classList.remove("is-copied");
      copyLabel.textContent = "Скопировать";
    }
  }

  if (copyButton) {
    copyButton.addEventListener("click", function () {
      var text = (currentShell === "windows" ? WINDOWS_BLOCK : LINUX_BLOCK).copy;
      var done = function () {
        copyButton.classList.add("is-copied");
        copyLabel.textContent = "Скопировано";
        window.setTimeout(resetCopy, 2000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, resetCopy);
      } else {
        resetCopy();
      }
    });
  }

  /* ---------- угольки и пыль ---------- */

  function spawnParticles(box, count, options) {
    if (!box || reduceMotion) return;
    for (var i = 0; i < count; i++) {
      var span = document.createElement("span");
      var grey = Math.random() < options.greyChance ? " grey" : "";
      var big = Math.random() < options.bigChance ? " big" : "";
      span.className = options.cls + grey + big;
      span.style.left = (2 + i * (96 / count) + (Math.random() * 4 - 2)).toFixed(1) + "%";
      span.style.animationDuration = (options.minDur + Math.random() * (options.maxDur - options.minDur)).toFixed(1) + "s";
      span.style.animationDelay = (-Math.random() * options.maxDur).toFixed(1) + "s";
      span.style.setProperty("--drift", (Math.random() * 2 * options.drift - options.drift).toFixed(1) + "px");
      if (options.sizes) {
        var size = options.sizes[Math.floor(Math.random() * options.sizes.length)];
        span.style.width = size + "px";
        span.style.height = size + "px";
      }
      box.appendChild(span);
    }
  }

  spawnParticles(document.getElementById("embers"), 40, {
    cls: "ember", greyChance: 0.28, bigChance: 0.15,
    minDur: 7, maxDur: 17, drift: 50
  });
  spawnParticles(document.getElementById("dust-layer"), 26, {
    cls: "dust", greyChance: 0, bigChance: 0,
    minDur: 14, maxDur: 28, drift: 60, sizes: [3, 3, 3, 4]
  });


  /* ---------- живые цифры с GitHub ---------- */

  var statDownloads = document.getElementById("stat-downloads");
  var statStars = document.getElementById("stat-stars");
  var hud = document.getElementById("hud");

  function fmt(n) {
    return n.toLocaleString("ru-RU");
  }

  function fetchJSON(url) {
    var controller = new AbortController();
    var timer = window.setTimeout(function () { controller.abort(); }, 8000);
    return fetch(url, { signal: controller.signal })
      .then(function (response) {
        window.clearTimeout(timer);
        if (!response.ok) { throw new Error("http " + response.status); }
        return response.json();
      });
  }

  if (statDownloads && statStars) {
    fetchJSON("https://api.github.com/repos/bubanya/bubanya/releases/latest")
      .then(function (release) {
        var total = (release.assets || []).reduce(function (sum, asset) {
          return sum + (asset.download_count || 0);
        }, 0);
        statDownloads.textContent = fmt(total);
        return fetchJSON("https://api.github.com/repos/bubanya/bubanya");
      })
      .then(function (repo) {
        statStars.textContent = fmt(repo.stargazers_count || 0);
      })
      .catch(function () {
        // сеть подвела — не врём цифрами, тихо убираем блок
        if (hud) { hud.classList.add("is-hidden"); }
      });
  }

  /* ---------- Konami: дождь алмазов ---------- */

  var KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown",
                "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "KeyB", "KeyA"];
  var konamiIndex = 0;

  // event.code — физическая клавиша: работает в любой раскладке
  function konamiKey(event) {
    if (event.key.indexOf("Arrow") === 0) {
      return event.key;
    }
    return event.code || "";
  }

  function gemRain() {
    for (var i = 0; i < 40; i++) {
      var gem = document.createElement("img");
      gem.src = "images/textures/diamond.png";
      gem.className = "gem-rain";
      gem.style.left = Math.random() * 96 + "vw";
      gem.style.width = (24 + Math.random() * 40) + "px";
      gem.style.height = gem.style.width;
      var fallTime = 2 + Math.random() * 2;
      gem.style.animationDuration = fallTime + "s";
      gem.style.animationDelay = (Math.random() * 0.8) + "s";
      document.body.appendChild(gem);
      window.setTimeout(function (node) {
        return function () { node.remove(); };
      }(gem), (fallTime + 1) * 1000);
    }
  }

  window.addEventListener("keydown", function (event) {
    var key = konamiKey(event);
    if (key === KONAMI[konamiIndex]) {
      konamiIndex += 1;
      if (konamiIndex === KONAMI.length) {
        konamiIndex = 0;
        gemRain();
      }
    } else {
      konamiIndex = key === KONAMI[0] ? 1 : 0;
    }
  });

  /* ---------- кнопка, которую не нажимать ---------- */

  var doomBtn = document.getElementById("doom-btn");
  if (doomBtn) {
    doomBtn.addEventListener("click", function () {
      window.open("https://www.youtube.com/watch?v=dQw4w9WgXcQ", "_blank", "noopener");
    });
  }

})();
