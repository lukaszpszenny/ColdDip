(function () {
  var root = document.body;
  var lang = root.getAttribute("data-lang") || "pl";
  var start = new Date(root.getAttribute("data-start"));
  var end = new Date(root.getAttribute("data-end"));
  var liveText = root.getAttribute("data-live");
  var pastText = root.getAttribute("data-past");

  var words = {
    pl: {
      d: ["dzień", "dni", "dni"],
      h: ["godzina", "godziny", "godzin"],
      m: ["minuta", "minuty", "minut"],
      s: ["sekunda", "sekundy", "sekund"],
      face: function (n, unit) { return "za " + n + " " + unit; },
      hourShort: function (n) { return "za " + n + " godz."; },
      minShort: function (n) { return "za " + n + " min"; },
      live: "Zlot właśnie trwa.",
      past: "Ten termin już minął. Tarcza zostaje jako pamiątka."
    },
    de: {
      d: ["Tag", "Tage"],
      h: ["Stunde", "Stunden"],
      m: ["Minute", "Minuten"],
      s: ["Sekunde", "Sekunden"],
      face: function (n, unit) { return "noch " + n + " " + unit; },
      hourShort: function (n) { return "noch " + n + " Std."; },
      minShort: function (n) { return "noch " + n + " Min."; },
      live: "Die Veranstaltung läuft.",
      past: "Der Termin liegt hinter uns. Das Zifferblatt bleibt als Andenken."
    },
    en: {
      d: ["day", "days"],
      h: ["hour", "hours"],
      m: ["minute", "minutes"],
      s: ["second", "seconds"],
      face: function (n, unit) { return n + " " + unit + " to go"; },
      hourShort: function (n) { return n + " hr to go"; },
      minShort: function (n) { return n + " min to go"; },
      live: "The event is on now.",
      past: "This date has passed. The watch face stays as a keepsake."
    }
  };
  var w = words[lang] || words.pl;

  function plural(n, forms) {
    if (forms.length === 2) return n === 1 ? forms[0] : forms[1];
    var n10 = n % 10;
    var n100 = n % 100;
    if (n === 1) return forms[0];
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return forms[1];
    return forms[2];
  }

  var dow = {
    pl: ["nd", "pn", "wt", "śr", "cz", "pt", "sb"],
    de: ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"],
    en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
  };
  var mon = {
    pl: ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"],
    de: ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"],
    en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
  };

  var nums = {
    d: document.querySelector('[data-n="d"]'),
    h: document.querySelector('[data-n="h"]'),
    m: document.querySelector('[data-n="m"]'),
    s: document.querySelector('[data-n="s"]')
  };
  var labs = {
    d: document.querySelector('[data-u="d"]'),
    h: document.querySelector('[data-u="h"]'),
    m: document.querySelector('[data-u="m"]'),
    s: document.querySelector('[data-u="s"]')
  };
  var grid = document.querySelector("[data-cd-grid]");
  var status = document.querySelector("[data-cd-status]");
  var sr = document.querySelector("[data-sr]");
  var clocks = document.querySelectorAll("[data-hhmm]");
  var secs = document.querySelectorAll("[data-ss]");
  var dows = document.querySelectorAll("[data-dow]");
  var faces = document.querySelectorAll("[data-days]");
  var lastSr = "";

  function pad(n) { return (n < 10 ? "0" : "") + n; }

  function faceLine(diff) {
    var sec = Math.floor(diff / 1000);
    var days = Math.floor(sec / 86400);
    var hours = Math.floor((sec % 86400) / 3600);
    var mins = Math.floor((sec % 3600) / 60);
    if (days >= 1) return w.face(days, plural(days, w.d));
    if (hours >= 1) return w.hourShort(hours);
    if (mins >= 1) return w.minShort(mins);
    if (lang === "de") return "gleich";
    if (lang === "en") return "any moment";
    return "za chwilę";
  }

  function tick() {
    var now = new Date();
    var diff = start.getTime() - now.getTime();
    var endDiff = end.getTime() - now.getTime();
    clocks.forEach(function (el) {
      el.textContent = pad(now.getHours()) + ":" + pad(now.getMinutes());
    });
    secs.forEach(function (el) { el.textContent = pad(now.getSeconds()); });
    var dayName = (dow[lang] || dow.pl)[now.getDay()];
    var monthName = (mon[lang] || mon.pl)[now.getMonth()];
    dows.forEach(function (el) {
      el.textContent = dayName + " " + now.getDate() + " " + monthName;
    });

    var line;
    if (diff > 0) {
      var sec = Math.floor(diff / 1000);
      var parts = {
        d: Math.floor(sec / 86400),
        h: Math.floor((sec % 86400) / 3600),
        m: Math.floor((sec % 3600) / 60),
        s: sec % 60
      };
      if (grid) grid.hidden = false;
      if (status) status.hidden = true;
      Object.keys(parts).forEach(function (key) {
        if (nums[key]) nums[key].textContent = String(parts[key]);
        if (labs[key]) labs[key].textContent = plural(parts[key], w[key]);
      });
      line = faceLine(diff);
      var spoken = parts.d + " " + plural(parts.d, w.d) + ", " +
        parts.h + " " + plural(parts.h, w.h) + ", " +
        parts.m + " " + plural(parts.m, w.m);
      if (sr && spoken !== lastSr && parts.s === 0) {
        sr.textContent = spoken;
        lastSr = spoken;
      }
    } else if (endDiff > 0) {
      line = lang === "pl" ? "trwa" : (lang === "de" ? "läuft" : "on now");
      if (grid) grid.hidden = true;
      if (status) {
        status.hidden = false;
        status.textContent = liveText || w.live;
      }
    } else {
      line = lang === "pl" ? "po zlocie" : (lang === "de" ? "vorbei" : "finished");
      if (grid) grid.hidden = true;
      if (status) {
        status.hidden = false;
        status.textContent = pastText || w.past;
      }
    }
    faces.forEach(function (el) { el.textContent = line; });
  }

  if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
    tick();
    setInterval(tick, 1000);
  }

  document.querySelectorAll(".ex-anim video").forEach(function (v) {
    v.play().catch(function () {});
  });
})();
