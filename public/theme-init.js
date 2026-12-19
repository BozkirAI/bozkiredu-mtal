try {
  var preset = localStorage.getItem("bozkiredu-theme-preset");
  var legacy = localStorage.getItem("color-scheme");
  var osDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  var chosen = preset || (legacy === "dark" ? "bw-dark" : legacy === "light" ? "bw-light" : osDark ? "bw-dark" : "bw-light");
  var darkPresets = { "bw-dark": "#000000", midnight: "#0b0f17", terminal: "#070c09", nordic: "#111821", forest: "#111a14", amber: "#14100c" };
  var lightPresets = { "bw-light": "#ffffff", paper: "#f7f4ec", latte: "#f5eee6", slate: "#f2f5f8" };
  var validPreset = darkPresets[chosen] || lightPresets[chosen] ? chosen : (osDark ? "bw-dark" : "bw-light");
  var isDark = Boolean(darkPresets[validPreset]);
  var mode = isDark ? "dark" : "light";
  var tcColor = darkPresets[validPreset] || lightPresets[validPreset] || "#ffffff";
  document.documentElement.dataset.theme = mode;
  document.documentElement.dataset.preset = validPreset;
  var meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) meta.setAttribute("content", mode);
  var tc = document.createElement("meta");
  tc.name = "theme-color";
  tc.id = "theme-color-override";
  tc.content = tcColor;
  document.head.appendChild(tc);
  var rawStore = localStorage.getItem("mtal-kampus-progress-v1");
  if (rawStore) {
    var parsed = JSON.parse(rawStore);
    if (parsed && parsed.settings) {
      if (parsed.settings.animationsEnabled === false) {
        document.documentElement.dataset.animations = "off";
      }
      if (parsed.settings.visualEffectsEnabled === false) {
        document.documentElement.dataset.effects = "off";
      }
    }
  }
} catch (e) {}
