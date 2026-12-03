import { writeFileSync } from "fs";
const { duckMood } = await import(process.env.DUCK ?? "./duck.mjs");
const [, , out, ...list] = process.argv;
const H = 240;
for (const spec of list) {
  const [species, moodName] = spec.split(":");
  const tree = duckMood(moodName, H, { still: true, species });
  const rects = [];
  const walk = (api, ox, oy, op) => {
    const n = api.__node; if (!n) return;
    const x = ox + (n.p.left ?? 0), y = oy + (n.p.top ?? 0);
    const o = op * (typeof n.p.opacity === "number" ? n.p.opacity : 1);
    if (n.p.bg && n.p.w && n.p.h) rects.push([x, y, n.p.w, n.p.h, n.p.bg, o]);
    for (const k of n.kids) walk(k, n.p.absolute ? x : x, n.p.absolute ? y : y, o);
  };
  walk(tree, 0, 0, 1);
  const xs = rects.map((r) => r[0]), ys = rects.map((r) => r[1]);
  const x0 = Math.min(...xs) - 24, y0 = Math.min(...ys) - 24;
  const x1 = Math.max(...rects.map((r) => r[0] + r[2])) + 24, y1 = Math.max(...rects.map((r) => r[1] + r[3])) + 24;
  const w = x1 - x0, h = y1 - y0;
  const body = rects.map(([x, y, rw, rh, c, o]) => {
    let fill = c, fo = o;
    if (/^#[0-9a-f]{8}$/i.test(c)) { fill = c.slice(0, 7); fo = o * parseInt(c.slice(7), 16) / 255; }
    return `<rect x="${+x.toFixed(2)}" y="${+y.toFixed(2)}" width="${+rw.toFixed(2)}" height="${+rh.toFixed(2)}" fill="${fill}"${fo < 1 ? ` fill-opacity="${+fo.toFixed(3)}"` : ""}/>`;
  }).join("\n");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${w} ${h}" width="${Math.round(w / 2)}" height="${Math.round(h / 2)}" shape-rendering="crispEdges">\n<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="28" fill="#181825"/>\n${body}\n</svg>\n`;
  writeFileSync(`${out}/${species}${moodName === "content" ? "" : "-" + moodName}.svg`, svg);
  console.log(species, moodName, rects.length, "rects");
}
