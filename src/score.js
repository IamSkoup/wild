// Erik Satie, Gymnopédie no. 1 (1888). Opening bars, adapted for a soft synthesised keyboard.
let nextCue = 0,
  lastChapter = -1,
  scoreGain,
  radioGain,
  radioNext = 0;
function scoreTick() {
  if (!ac) return;
  let t = ac.currentTime;
  if (!scoreGain) {
    scoreGain = ac.createGain();
    scoreGain.connect(master);
    radioGain = ac.createGain();
    radioGain.connect(master);
  }
  let car = world.niva,
    radio = playing && screenMode === "game" && car?.radio && power(car) && dist(player, car) < 16;
  scoreGain.gain.setTargetAtTime(radio ? 0 : settings.music, t, 0.12);
  radioGain.gain.setTargetAtTime(radio ? settings.music * min(1, 3 / max(1, dist(player, car))) : 0, t, 0.12);
  if (!settings.music || !playing || screenMode !== "game" || sleeping || t < (radio ? radioNext : nextCue))
    return;
  let chapter = world.story,
    arrival = chapter !== lastChapter && [1, 4, 5].includes(chapter);
  let sunset = daylight() < 0.75 && daylight() > 0.11;
  if (
    !radio &&
    !arrival &&
    (!sunset || min(dist(player, bench), dist(player, pier), dist(player, tower)) > 32)
  )
    return;
  if (radio) radioNext = t + (chapter === 4 ? 15 : 22);
  else {
    lastChapter = chapter;
    nextCue = t + (arrival ? 44 : 230);
  }
  let beat = chapter === 4 ? 1.08 : 0.93;
  function key(note, offset, len, vol) {
    let when = t + 0.15 + offset * beat,
      f = 440 * 2 ** ((note - 69) / 12);
    for (let k of [1, 2, 3]) {
      let osc = ac.createOscillator(),
        gain = ac.createGain();
      osc.frequency.value = f * k;
      gain.gain.setValueAtTime(0.00001, when);
      gain.gain.linearRampToValueAtTime(vol / (k * k), when + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.00001, when + beat * (len + 1.5));
      osc.connect(gain);
      gain.connect(radio ? radioGain : scoreGain);
      osc.start(when);
      osc.stop(when + beat * (len + 1.6));
    }
  }
  for (let i = 0; i < (chapter === 4 ? 4 : 8); i++) {
    key(i % 2 ? 38 : 43, i * 3, 3, 0.115);
    for (let n of i % 2 ? [57, 61, 66] : [59, 62, 66]) key(n, i * 3 + 1, 2, 0.075);
  }
  if (chapter !== 4)
    [78, 81, 79, 78, 73, 71, 73, 74, 69].forEach((n, i) => key(n, 13 + i, i === 8 ? 3 : 1, 0.104));
}
