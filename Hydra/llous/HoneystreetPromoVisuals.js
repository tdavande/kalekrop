const r2Base = "https://media.dubstate.co.uk";

const r2Images = [
  `${r2Base}/yesca.png`,
  `${r2Base}/lizzie.png`,
  `${r2Base}/sheri.png`,
  `${r2Base}/llou.png`,
  `${r2Base}/date.png`,
  `${r2Base}/honeystreet.png`
];

s1.initVideo(`${r2Base}/breakdancer.mp4`);

// Clear any previous timers on re-run
if (window._yescaStartTimeout) clearTimeout(window._yescaStartTimeout);
if (window._yescaFlash) clearInterval(window._yescaFlash);

let wordIdx = 0;
let showPng = 0;
let ready = false;
let visualStopped = false;

const rampStartMs = performance.now();
const rampDurationMs = 29000;

const ramp01 = () => Math.min(1, Math.max(0, (performance.now() - rampStartMs) / rampDurationMs));

const ramp02 = () => Math.min(50, Math.max(0, (performance.now() - rampStartMs) / rampDurationMs));

function loadImageToSource(url, onDone) {
  const loader = new Image();
  loader.crossOrigin = "anonymous";
  loader.onload = () => {
    s0.initImage(url);
    ready = true;
    if (onDone) onDone();
  };
  loader.src = url;
}

loadImageToSource(r2Images[0]);

// Enable audio input for a.fft[0] / a.fft[3]
//a.show()
a.setCutoff(5) // raise this to require louder audio before reacting
a.setSmooth(0.5)

// Key out white on s1 (breakdancer video), tint, and tile
const dancerNoWhite = src(s1)
  .luma(0.1, 0.1)
  .invert()
  .color(1, 0.6, 0.2)
  .repeat(6, 4);

// Background visual routed to o1
noise(ramp02,() => a.fft[0],() => a.fft[0])
  .color(1, 0.2, 0.1)
  .modulate(noise(2.5, 0.5), 5)
  .mask(src(s1).modulatePixelate(noise(5, 1)))
  .modulate(o0)
  .add(dancerNoWhite,ramp01)
  .out(o1);

// Final output on o0: stops to black once the single pass finishes
src(o1)
  .layer(
    src(s0).mult(solid(1, 1, 1, () => showPng))
  )
  .mult(solid(1, 1, 1, () => (visualStopped ? 0 : 1)))
  .out(o0);

// 133 BPM (~451 ms per quarter-note beat)
const beatMs = (60 / 133) * 1000;
const dropDelayMs = 29000;

function startFlashPassOnce() {
  let imgIdx = 0;
  let flashStep = 0;
  const flashesPerImage = 4;
  const stepsPerImage = flashesPerImage * 2; // 4 flashes = 8 show/hide steps
  const lastImageHoldMs = 30000;

  if (window._yescaHoldTimeout) clearTimeout(window._yescaHoldTimeout);

  window._yescaFlash = setInterval(() => {
    if (imgIdx >= r2Images.length) {
      clearInterval(window._yescaFlash);
      const lastUrl = r2Images[r2Images.length - 1];
      loadImageToSource(lastUrl, () => {
        if (!visualStopped) showPng = 1;
      });
      window._yescaHoldTimeout = setTimeout(() => {
        showPng = 0;
        visualStopped = true;
      }, lastImageHoldMs);
      return;
    }

    if (flashStep % 2 === 0) {
      showPng = 0;
      loadImageToSource(r2Images[imgIdx], () => {
        if (!visualStopped) showPng = 1;
      });
    } else {
      showPng = 0;
    }

    flashStep++;

    if (flashStep >= stepsPerImage) {
      flashStep = 0;
      imgIdx++;
    }
  }, beatMs);
}

// Sleep for 29 seconds after run before starting the single flash pass
window._yescaStartTimeout = setTimeout(() => {
  startFlashPassOnce();
}, dropDelayMs);