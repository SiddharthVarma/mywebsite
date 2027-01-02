// The pixel Earth from Six Hundred, for the horizon at the bottom of the homepage: a world map wrapped onto a sphere,
// drawn as pixel art in the game's green and blue with a black outline and ice caps. Each block of the disc is traced
// back to the latitude and longitude it shows (an orthographic projection), and the map is read there. A plain script
// (not a module) so the page also works opened as a file: globe(n, iceFrom) makes a canvas n blocks across, and
// .paint(spin, rows) paints it turned to that longitude.

// The world in 2° cells (180 across, 90 down from 90°N, columns from 180°W), one bit a cell, set for land: Natural
// Earth's 1:50m land (public domain), a cell counted as land when most of it is.
const LAND =
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAPgP8DAAAAAAAAAAAAAAAAAAAAAAD8/////wcAAABAAAACAAAAAAAAAAAAhP/w//8PAPABAAAAwAMAAAAAAAAAQADEh////wAABAAAAADgAAAAAAAAAAAQAREA/v8PAAAAAAwA/H8AGAAAAAAA8BFvD8D/fwAAAAAgAPj/PwMDAACAAAD4w/wH8P8HAAAAAAL7//9//xsAAP/ff3+68YD/HwAA+A8A9////////3/g/////x8++B8AAOD/0//7////////jP////+/6QE/gAcA38///////////w/w/////wAY4AEAAHz+//////////9/gP////8HeAAcAADw5///////////+ADgAf7/f4AvAAAAAH78////////H0AAAAiA//8f8AcAAIAB4////////38ADwAAAOD//5//AQAAFBT/////////A3AAAAAA/v//+T8AAGDj//////////8AAwAAAMD/////AwAAsP//////////LwAAAAAA8P///2EAAAD+//////////8CAAAAAAD///8/AAAA4P//f///////BwAAAAAA8P///wYAAAD+/uHz/////z8AAAAAAAD///8HAAAA/JgPPP//////IQAAAAAA8P//PwAAAMAH8v7n/////wcAAAAAAAD///8BAAAAPgD6P/7///8xEAAAAAAA4P//DwAAAIBBAP/n////f4YAAAAAAAD8//8AAAAA+AcA//////8DDwAAAAAAgP//AwAAAMD/APD/////PwAAAAAAAADw/x8AAAAA/n////////8HAAAAAAAAAP4DAgAAAOD////7////fwAAAAAAAACgHyAAAACA//9/f/7///8DAAAAAAAAAPABAAAAAPj//+cP+P//HwAAAAAAAAAAHiAAAADA/////g////8AAAAAAAAAAOAhCAAAAPz//99/4D//AgAAAAAAAAAAPAMGAADA////+Qf84AcAAAAAAAAAAAA/AAAAAPz//78fgAf+QAAAAAAAAAAAAA8AAADA////ewA4gA8EAAAAAAAAAADAAAAAAPz///8BgAP4AQAAAAAAAAAAAAgKAADA////TwAwAAwAAAAAAAAAAAAA8Q8AAPj///8HAAEIAAEAAAAAAAAAAID/AQAA////fwBAAAEQAAAAAAAAAAAA+P8AAGDg//8DAAA0GAAAAAAAAAAAAID/HwAAAPj/HwAAgMIBAAAAAAAAAAAA/P8BAACA//8AAAAYHwAAAAAAAAAAAMD/fwAAAPj/BwAAAOMFAQAAAAAAAAAA/P8/AACA/z8AAABgTMABAAAAAAAAAOD//w8AAPD/AwAAAAQAeAAAAAAAAAAA/P//AQAA/z8AAACAB4APAAAAAAAAAID//w8AAOD/AwAAAAAAkAAAAAAAAAAA+P//AAAA/j8AAAAAAAAAAAAAAAAAAAD//wcAAPD/QwAAAACAIwAAAAAAAAAA8P9/AAAA/z8EAAAAAD4GAAAAAAAAAAD8/wMAAPD/cQAAAAD4fwAAAAAAAAAAgP8/AAAA/w8HAAAAgP8HAAAAAAAAAAD4/wMAAOD/MAAAAAD//wEAAAAAAAAAgP8PAAAA/g8DAAAA+P8fAAAAAAAAAAD4PwAAAOB/EAAAAID//wMAAAAAAAAAgP8DAAAA/AMAAAAA+P9/AAAAAAAAAAD8HwAAAMA/AAAAAID//wcAAAAAAAAAwP8AAAAA+AEAAAAA8P9/AAAAAAAAAAD8DwAAAIAPAAAAAAAP/gMAAAAAAAAAwD8AAAAAAAAAAAAAEIAfAAAAAAAAAAD+AwAAAAAAAAAAAAAA8AEAAAAAAAAA4AcAAAAAAAAAAAAAAAAAAAYAAAAAAAA+AAAAAAAAAAAAAAAAgAAQAAAAAAAA4AMAAAAAAAAAAAAAAAAIgAEAAAAAAAAeAAAAAAAAAAAAAAAAAAAMAAAAAAAA4AEAAAAAAAAAAAAAAAAAAAAAAAAAAAAPAAAAAAAAAAAAAAAAAAAAAAAAAAAA4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAAAAAAAA4AOD/j/sDAAAAAAAAAAA0AAAAAAAA/P/h/////w8AAAAAAAAAwAcAAED5////z///////PwAAAAAAMAL4AACA//////////////8HAADA/4f//wMAAP7/////////////BwAA+P////8DAMD///////////////8AAOD/////BwAO/v//////////////BwAA/P////8PAPT//////////////z8AAPH//////+f/////////////////P/D/////////////////////////////////////////////////////////////////////////////////////////';
const DEG = 2,
  COLS = 360 / DEG,
  ROWS = 180 / DEG,
  BITS = Uint8Array.from(atob(LAND), ch => ch.charCodeAt(0));
const OCEAN = [63, 81, 181],
  GROUND = [76, 175, 80],
  ICE = [228, 236, 244];

function landAt(lat, lon) {
  const r = Math.min(ROWS - 1, Math.max(0, Math.floor((90 - lat) / DEG))),
    c = ((Math.floor((lon + 180) / DEG) % COLS) + COLS) % COLS,
    k = r * COLS + c;
  return (BITS[k >> 3] >> (k & 7)) & 1;
}

// A canvas of N × N blocks, and a way to paint the globe into it turned to any angle (spin: the longitude facing us).
// iceFrom is the latitude the northern ice starts at (62 in the game, higher for a thinner cap). Each block's latitude
// and longitude are worked out once, so a frame is only lookups; paint(spin, rows) paints just the top `rows` rows,
// which is all the homepage ever shows.
function globe(N = 32, iceFrom = 62) {
  const OUTLINE = 1 - 1.15 / N, // the outermost ring of blocks is the black outline
    canvas = document.createElement('canvas'),
    gctx = canvas.getContext('2d'),
    img = gctx.createImageData(N, N),
    d = img.data,
    LAT = new Float32Array(N * N),
    LON = new Float32Array(N * N),
    KIND = new Uint8Array(N * N); // 0 outside the disc, 1 the outline, 2 the world
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = ((i + 0.5) / N) * 2 - 1,
        y = ((j + 0.5) / N) * 2 - 1,
        r2 = x * x + y * y,
        q = j * N + i;
      if (r2 > 1) continue;
      if (Math.sqrt(r2) > OUTLINE) {
        KIND[q] = 1;
        continue;
      }
      KIND[q] = 2;
      LAT[q] = (Math.asin(-y) * 180) / Math.PI;
      LON[q] = (Math.atan2(x, Math.sqrt(1 - r2)) * 180) / Math.PI;
    }
  canvas.width = canvas.height = N;
  canvas.paint = (spin, rows = N) => {
    rows = Math.min(N, Math.max(0, Math.ceil(rows)));
    for (let q = 0, end = rows * N; q < end; q++) {
      const p = q * 4;
      if (KIND[q] === 0) {
        d[p + 3] = 0;
        continue;
      }
      if (KIND[q] === 1) {
        d[p] = d[p + 1] = d[p + 2] = 0;
        d[p + 3] = 255;
        continue;
      }
      const lat = LAT[q],
        lon = LON[q] + spin,
        lon360 = ((lon % 360) + 360) % 360,
        land = landAt(lat, lon),
        // the ice caps are bands of latitude, so they stay in view as it turns; Greenland's ice sheet covers it
        // from its southern tip (its longitudes, narrower below 67°N so Iceland and Baffin Island stay green)
        greenland = land && lat > 59.5 && lon360 > 300 && lon360 < (lat < 67 ? 328 : 342),
        ice = lat > iceFrom || lat < -55 || greenland,
        c = ice ? ICE : land ? GROUND : OCEAN;
      d[p] = c[0];
      d[p + 1] = c[1];
      d[p + 2] = c[2];
      d[p + 3] = 255;
    }
    gctx.putImageData(img, 0, 0, 0, 0, N, rows);
    return canvas;
  };
  return canvas;
}
