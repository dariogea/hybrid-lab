const { chromium } = require("playwright"),
  fs = require("fs"),
  http = require("http");
const srv = http.createServer((req, res) => {
  let p =
    new URL(req.url, "http://localhost").pathname.slice(1) || "index.html";
  if (
    !/^[\w./-]+$/.test(p) ||
    p.includes("..") ||
    !fs.existsSync(p) ||
    !fs.statSync(p).isFile()
  ) {
    res.writeHead(404).end();
    return;
  }
  res.setHeader(
    "content-type",
    {
      html: "text/html;charset=utf-8",
      js: "application/javascript",
      css: "text/css",
      webmanifest: "application/manifest+json",
      woff2: "font/woff2",
      png: "image/png",
    }[p.split(".").pop()] || "application/json",
  );
  res.end(fs.readFileSync(p));
});
(async () => {
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const url = "http://127.0.0.1:" + srv.address().port + "/";
  const b = await chromium.launch({ channel: "chrome" });
  for (let platform of ["android", "ios"]) {
    let page = await b.newPage({
      viewport: { width: 390, height: 844 },
      serviceWorkers: "block",
    });
    let err = 0;
    page.on("pageerror", () => err++);
    let code = fs.readFileSync("index.html", "utf8");
    let idx = code.indexOf("function nativeSetup()");
    code =
      code.slice(0, idx) +
      '\nwindow.bridgeTest={ready:()=>nativeHealthReady, sync:nativeSync, count:()=>H?.workouts.length||0, types:()=>H?.workouts.map(w=>w.type), stamp:()=>store.get("hl-nlast"), walks:()=>LocalDB.keys().some(k=>k.startsWith("salud/y")&&LocalDB.raw(k).walks?.length)};\n' +
      code.slice(idx);
    await page.addInitScript((platform) => {
      let calls = 0,
        mode = "fail",
        asked = 0;
      const permissions = () => ({
        readAuthorized: mode === "denied" ? [] : ["steps", "workouts"],
      });
      window.bridgeMock = {
        set: (m) => (mode = m),
        calls: () => calls,
        asked: () => asked,
      };
      window.Capacitor = {
        getPlatform: () => platform,
        isNativePlatform: () => true,
        Plugins: {
          Health: {
            isAvailable: async () => ({ available: true }),
            requestAuthorization: async () => {
              asked++;
              return permissions();
            },
            checkAuthorization: async () => permissions(),
            queryAggregated: async () => ({
              samples: [{ startDate: "2026-11-11T12:00:00Z", value: 10 }],
            }),
            readSamples: async () => {
              if (platform === "android") throw Error("Missing permission");
              return { samples: [] };
            },
            queryWorkouts: async ({ anchor }) => {
              calls++;
              if (anchor && mode === "fail") throw Error("interrupted");
              const workoutType = anchor ? "swimming" : "walking",
                day = anchor ? "11" : "10";
              return {
                workouts: [
                  {
                    workoutType,
                    startDate: "2026-11-" + day + "T12:00:00Z",
                    endDate: "2026-11-" + day + "T12:40:00Z",
                  },
                ],
                anchor: !anchor || mode === "loop" ? "next" : undefined,
              };
            },
          },
        },
      };
    }, platform);
    await page.route("**/*", (r) =>
      r.request().isNavigationRequest()
        ? r.fulfill({ contentType: "text/html;charset=utf-8", body: code })
        : r.request().url().startsWith(url)
          ? r.continue()
          : r.fulfill({ json: [] }),
    );
    await page.goto(url);
    await page.waitForFunction(() => window.bridgeTest?.ready(), null, {
      timeout: 10000,
    });
    const result = await page.evaluate(async () => {
      const platform = window.Capacitor.getPlatform();
      const m = bridgeMock,
        t = bridgeTest;
      await t.sync({ quiet: true });
      if (m.calls()) return "opt-in";
      if (platform === "android") {
        m.set("denied");
        await t.sync({ ask: true });
        if (m.calls() || t.stamp()) return "denied";
        m.set("fail");
      }
      await t.sync({ ask: true });
      if (m.calls() !== 2 || t.stamp() || t.count()) return "partial";
      m.set("loop");
      await t.sync({ quiet: true });
      if (m.calls() !== 4 || t.stamp()) return "loop";
      m.set("ok");
      await t.sync({ quiet: true });
      if (
        t.count() !== 2 ||
        !t.stamp() ||
        !t.walks() ||
        !t.types().includes("Swimming")
      )
        return "retry";
      await t.sync({ quiet: true });
      if (t.count() !== 2 || m.asked() !== (platform === "android" ? 2 : 1))
        return "duplicate";
      return "ok";
    });
    console.log(platform, result, err);
    if (result !== "ok" || err) throw Error("bridge");
    await page.close();
  }
  await b.close();
  srv.close();
})().catch((e) => {
  console.error("Fallo en el puente simulado");
  process.exit(1);
});
