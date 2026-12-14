// Wind Caddy: wind screen logic. Written by Claude.
// Gets your rough location, pulls live wind from Open-Meteo, and reads the
// compass live to show the wind relative to where the phone points.

(function () {
  "use strict";

  var REFRESH_MS = 5 * 60 * 1000; // Open-Meteo updates about every 15 min
  var CALM_MPH = 2;

  var el = {
    place: document.getElementById("place"),
    arrow: document.getElementById("arrow"),
    topMark: document.getElementById("topMark"),
    headline: document.getElementById("headline"),
    speed: document.getElementById("speed"),
    gusts: document.getElementById("gusts"),
    temp: document.getElementById("temp"),
    enable: document.getElementById("enable"),
    hint: document.getElementById("hint"),
    updated: document.getElementById("updated"),
    total: document.getElementById("total"),
    windPart: document.getElementById("windPart"),
    tempPart: document.getElementById("tempPart"),
    aimHint: document.getElementById("aimHint")
  };

  var state = {
    coords: null,
    weather: null,   // { from, speed, gusts, temp, dataTime }
    checkedAt: null,
    heading: null   // where the top of the phone points, degrees from north
  };

  // ---------- Wind wording ----------

  var COMPASS = ["north", "northeast", "east", "southeast",
                 "south", "southwest", "west", "northwest"];

  function compassName(deg) {
    return COMPASS[Math.round(norm(deg) / 45) % 8];
  }

  // rel = where the wind comes FROM, measured clockwise from the shot line.
  // 0 = straight into your face, 90 = from your right, 180 = from behind.
  var SHOT_PHRASES = [
    "into you",
    "into you from the right",
    "across from the right",
    "behind you from the right",
    "helping, from behind",
    "behind you from the left",
    "across from the left",
    "into you from the left"
  ];

  function shotPhrase(rel) {
    return SHOT_PHRASES[Math.round(norm(rel) / 45) % 8];
  }

  function norm(deg) {
    return ((deg % 360) + 360) % 360;
  }

  // ---------- Drawing ----------

  function render() {
    var w = state.weather;
    if (!w) return;

    var speed = Math.round(w.speed);
    el.speed.textContent = speed + " mph";
    el.gusts.textContent = Math.round(w.gusts) + " mph";
    el.temp.textContent = Math.round(w.temp) + "°F";

    var calm = w.speed < CALM_MPH;
    var arrowDeg;
    var relForEffect = null;

    if (state.heading === null) {
      // No compass yet: north is up, arrow shows where the wind is blowing.
      arrowDeg = w.from + 180;
      el.topMark.textContent = "N";
      el.headline.textContent = calm
        ? "Calm right now"
        : speed + " mph from the " + compassName(w.from);
    } else {
      // Live: the way the phone points is up, arrow shows the wind against it.
      var rel = norm(w.from - state.heading);
      relForEffect = rel;
      arrowDeg = rel + 180;
      el.topMark.textContent = "TARGET";
      el.headline.textContent = calm
        ? "Calm, play it straight"
        : speed + " mph, " + shotPhrase(rel);
    }

    arrowDeg = norm(arrowDeg);
    if (arrowAngle === null) {
      arrowAngle = arrowDeg;
    } else {
      var delta = norm(arrowDeg - arrowAngle + 180) - 180; // shortest turn
      arrowAngle += delta;
    }
    el.arrow.style.transform = "rotate(" + arrowAngle + "deg)";
    el.arrow.classList.add("ready");
    renderEffect(w, relForEffect);
    renderUpdated();
  }

  function renderUpdated() {
    if (!state.weather) return;
    var t = state.weather.dataTime;
    var timeText = t.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    var mins = Math.round((Date.now() - state.checkedAt) / 60000);
    var checked = mins < 1 ? "just now" : mins + " min ago";
    el.updated.textContent = "Wind reading from " + timeText + " · checked " + checked;
  }

  // ---------- Location and weather ----------

  function getPosition() {
    return new Promise(function (resolve, reject) {
      if (!navigator.geolocation) {
        reject(new Error("no-geo"));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        function (p) { resolve(p.coords); },
        reject,
        { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 }
      );
    });
  }

  function fetchWeather(coords) {
    var url = "https://api.open-meteo.com/v1/forecast" +
      "?latitude=" + coords.latitude.toFixed(3) +
      "&longitude=" + coords.longitude.toFixed(3) +
      "&current=temperature_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m" +
      "&wind_speed_unit=mph&temperature_unit=fahrenheit&timezone=auto";

    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error("weather-" + r.status);
      return r.json();
    }).then(function (data) {
      var c = data.current;
      // Open-Meteo gives local time without an offset; turn it into a real time.
      var dataTime = new Date(Date.parse(c.time + ":00Z") - data.utc_offset_seconds * 1000);
      return {
        from: c.wind_direction_10m,
        speed: c.wind_speed_10m,
        gusts: c.wind_gusts_10m,
        temp: c.temperature_2m,
        dataTime: dataTime
      };
    });
  }

  function refresh() {
    var coordsPromise = state.coords ? Promise.resolve(state.coords) : getPosition();
    return coordsPromise.then(function (coords) {
      state.coords = coords;
      el.place.textContent = "Using your rough location";
      return fetchWeather(coords);
    }).then(function (w) {
      state.weather = w;
      state.checkedAt = Date.now();
      render();
    }).catch(function (err) {
      if (err && err.code === 1) {
        el.headline.textContent = "Allow location to get the wind";
        el.place.textContent = "Settings › Privacy › Location Services › Safari Websites";
      } else if (!state.weather) {
        el.headline.textContent = "Couldn't get the wind. Reload the page to try again.";
      }
      // If we already have a reading, keep showing it.
    });
  }

  // ---------- Distance effect ----------
  // Rules of thumb, all against a calm 75°F day:
  //   headwind: about 1% longer per mph
  //   tailwind: about 0.5% shorter per mph
  //   temperature: about 1% longer per 10°F colder (shorter when warmer)
  var BASE_TEMP_F = 75;
  var HEAD_PCT_PER_MPH = 1;
  var TAIL_PCT_PER_MPH = 0.5;
  var TEMP_PCT_PER_10F = 1;

  // Shown numbers only change when the real value moves clearly past the
  // next whole percent, so they don't flicker as the phone wobbles.
  var shown = {};
  function steady(key, value) {
    if (shown[key] === undefined || Math.abs(value - shown[key]) > 0.7) {
      shown[key] = Math.round(value);
    }
    return shown[key];
  }

  function signed(n) {
    if (n === 0) return "0%";
    return (n > 0 ? "+" : "−") + Math.abs(n) + "%";
  }

  function windPercent(head) {
    // head > 0: into you (plays longer). head < 0: behind you (plays shorter).
    return head >= 0 ? head * HEAD_PCT_PER_MPH : head * TAIL_PCT_PER_MPH;
  }

  function tempPercent(tempF) {
    return (BASE_TEMP_F - tempF) / 10 * TEMP_PCT_PER_10F;
  }

  function aimHint(cross) {
    // cross > 0: wind from the right, pushes the ball left, so aim right.
    var side = cross > 0 ? "right" : "left";
    var c = Math.abs(cross);
    if (c < 3) return "Aim straight";
    if (c < 10) return "Aim a touch " + side;
    return "Aim well " + side;
  }

  function renderEffect(w, rel) {
    var tempPct = steady("temp", tempPercent(w.temp));
    el.tempPart.textContent = "Temp " + signed(tempPct);

    if (rel === null) {
      el.windPart.textContent = "Wind: point at target";
      el.total.textContent = playsText(tempPct);
      el.aimHint.textContent = "";
      return;
    }

    var r = rel * Math.PI / 180;
    var head = w.speed * Math.cos(r);  // + into you, − behind you
    var cross = w.speed * Math.sin(r); // + from the right, − from the left

    var windPct = steady("wind", windPercent(head));
    el.windPart.textContent = "Wind " + signed(windPct);
    el.total.textContent = playsText(windPct + tempPct);
    el.aimHint.textContent = aimHint(cross);
  }

  function playsText(total) {
    if (total === 0) return "Plays about normal";
    return "Plays " + Math.abs(total) + "% " + (total > 0 ? "longer" : "shorter");
  }

  // ---------- Live compass ----------
  // The heading updates as the phone turns. A little smoothing keeps the
  // arrow from jittering: we average the direction as a point on a circle,
  // so 359 and 1 blend to 0, not 180.

  var SMOOTH = 0.2; // 0..1, higher follows faster
  var smooth = null; // { x, y }
  var drawQueued = false;
  var arrowAngle = null; // unwrapped, so the arrow never spins the long way

  function onHeading(deg) {
    var rad = deg * Math.PI / 180;
    var x = Math.cos(rad), y = Math.sin(rad);
    if (!smooth) {
      smooth = { x: x, y: y };
    } else {
      smooth.x += (x - smooth.x) * SMOOTH;
      smooth.y += (y - smooth.y) * SMOOTH;
    }
    state.heading = norm(Math.atan2(smooth.y, smooth.x) * 180 / Math.PI);
    if (!drawQueued) {
      drawQueued = true;
      requestAnimationFrame(function () {
        drawQueued = false;
        render();
      });
    }
  }

  function onIos(e) {
    if (typeof e.webkitCompassHeading === "number" && !isNaN(e.webkitCompassHeading)) {
      onHeading(e.webkitCompassHeading);
    }
  }

  function onAbsolute(e) {
    if (e.absolute !== false && typeof e.alpha === "number") {
      onHeading(norm(360 - e.alpha));
    }
  }

  function startCompass() {
    window.addEventListener("deviceorientation", onIos, true);
    window.addEventListener("deviceorientationabsolute", onAbsolute, true);
    setTimeout(function () {
      if (state.heading === null) {
        el.hint.textContent = "No compass reading yet. Try moving the phone in a figure eight.";
      }
    }, 3000);
  }

  function needsPermissionTap() {
    return window.DeviceOrientationEvent &&
      typeof DeviceOrientationEvent.requestPermission === "function";
  }

  function onEnable() {
    // iPhone only asks for compass access from a tap.
    DeviceOrientationEvent.requestPermission().then(function (answer) {
      if (answer !== "granted") throw new Error("denied");
      el.enable.hidden = true;
      el.hint.textContent = "Point the top of your phone at the target.";
      startCompass();
    }).catch(function () {
      el.hint.textContent = "Compass access was turned down. Close and reopen the page to ask again.";
    });
  }

  // ---------- Start ----------

  if (needsPermissionTap()) {
    el.enable.hidden = false;
    el.enable.addEventListener("click", onEnable);
    el.hint.textContent = "Tap once so the compass can follow your phone.";
  } else {
    startCompass();
  }

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible" &&
        (!state.checkedAt || Date.now() - state.checkedAt > 2 * 60 * 1000)) {
      refresh();
    }
  });

  setInterval(refresh, REFRESH_MS);
  setInterval(renderUpdated, 30 * 1000);
  refresh();
})();
