/* vozes: ranking das mais naturais */
function voices() {
  let v = [];
  try {
    v = speechSynthesis.getVoices().filter((x) => x.lang.toLowerCase().startsWith({ pt: "pt", es: "es", en: "en", zh: "zh", gn: "es" }[LANG] || "pt"));
  } catch (e) {
  }
  const s = (x) => (/natural|neural|online/i.test(x.name) ? 6 : 0) + (/google/i.test(x.name) ? 3 : 0) + (/francisca|antonio|thalita|brenda|donato|fernanda|luciana|felipe|giovanna|leila/i.test(x.name) ? 2 : 0) + (/pt[-_]BR/i.test(x.lang) ? 2 : 0);
  return v.sort((a, b) => s(b) - s(a));
}
function voiceFor(a) {
  const V = voices();
  return V.find((x) => x.name === a.v) || V[a.vi % (V.length || 1)];
}
