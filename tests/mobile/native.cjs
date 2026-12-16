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
      '\nwindow.bridgeTest={existing:async()=>{PERF.onb=true;await LocalDB.doc("perfil/datos").set({onb:true})},ready:()=>nativeHealthReady, sleep:()=>H?.daily.find(d=>d.d==="2026-11-11")?.sleep, sync:nativeSync, count:()=>H?.workouts.length||0, types:()=>H?.workouts.map(w=>w.type), stamp:()=>store.get("hl-nlast"), walks:()=>LocalDB.keys().some(k=>k.startsWith("salud/y")&&LocalDB.raw(k).walks?.length)};\n' +
      code.slice(idx);
    await page.addInitScript((platform) => {
      let calls = 0,
        mode = localStorage.getItem("hl-nauth") ? "ok" : "fail",
        asked = 0;
      const permissions = () => ({
        readAuthorized: mode === "denied" ? [] : ["steps", "workouts"],
      });
      const originalInterval = window.setInterval;
      window.setInterval = (fn, delay, ...args) => {
        if (delay === 600000 && fn.name === "scheduleNativeHealth")
          window.bridgeMock.periodic = fn;
        return originalInterval(fn, delay, ...args);
      };
      window.bridgeMock = {
        sent: [],
        prompts: 0,
        grant: false,
        extra: [],
        set: (m) => (mode = m),
        calls: () => calls,
        asked: () => asked,
      };
      window.Capacitor = {
        getPlatform: () => platform,
        isNativePlatform: () => true,
        Plugins: {
          LocalNotifications: {
            requestPermissions: async () => {
              bridgeMock.prompts++;
              return { display: bridgeMock.grant ? "granted" : "denied" };
            },
            checkPermissions: async () => ({ display: bridgeMock.grant ? "granted" : "denied" }),
            schedule: async ({ notifications }) => bridgeMock.sent.push(...notifications),
          },
          App: {
            addListener(event, callback) {
              if (event === "appStateChange")
                window.bridgeMock.resume = () => callback({ isActive: true });
            },
          },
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
            readSamples: async ({dataType}) => {
              if (platform === "android") throw Error("Missing permission");
              if (dataType === "sleep") {
                const sample = { startDate: "2026-11-11T08:00:00Z", endDate: "2026-11-11T10:00:00Z", sleepState: "asleep" };
                return {samples: [sample, {...sample, sleepState: "deep"}]};
              }
              return { samples: [] };
            },
            queryWorkouts: async ({ anchor }) => {
              calls++;
              if (anchor && mode === "fail") throw Error("interrupted");
              const workoutType = anchor ? "swimming" : "walking",
                day = anchor ? "11" : "10";
              return {
                workouts: [
                  ...(anchor ? [] : bridgeMock.extra),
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
      await t.existing();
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
      if (platform === "ios" && t.sleep() !== 2) return "sleep overlap";
      document.querySelector("[data-sync]").click();
      return "ok";
    });
    console.log(platform, result, err);
    if (result !== "ok" || err) throw Error("bridge");
    page.setDefaultTimeout(5000);
    await page.waitForSelector("#syCard [data-npause]");
    const before = await page.evaluate(() => bridgeMock.calls());
    await page.evaluate(() => {
      bridgeMock.periodic();
      bridgeMock.resume();
    });
    await page.waitForFunction(n => bridgeMock.calls() === n + 2, before);
    await page.locator("[data-npause]").click();
    await page.evaluate(() => {
      bridgeMock.periodic();
      bridgeMock.resume();
    });
    await page.waitForTimeout(600);
    if ((await page.evaluate(() => bridgeMock.calls())) !== before + 2)
      throw Error("Se leyó Salud durante la pausa");
    await page.locator("[data-npause]").click();
    await page.waitForFunction(n => bridgeMock.calls() === n + 4, before);
    if (err || (await page.evaluate(() => bridgeMock.asked())) !== (platform === "android" ? 2 : 1))
      throw Error("Se volvió a pedir permiso");
    // Tras recargar, el consentimiento previo activa la lectura sin mostrar otro diálogo.
    await page.reload();
    await page.waitForFunction(() => window.bridgeTest?.ready());
    await page.waitForFunction(() => bridgeMock.calls() >= 2);
    if (await page.evaluate(() => bridgeMock.asked() || bridgeTest.count() !== 2))
      throw Error("Fallo al volver a abrir la app");
    await page.evaluate(() => document.querySelector("[data-sync]").click());
    const toggle = page.locator("#syCard [data-activity-alerts]");
    await toggle.waitFor();
    if (await page.evaluate(() => bridgeMock.prompts || bridgeMock.sent.length || !document.querySelector("#zip")))
      throw Error("Aviso no solicitado o falta el ZIP");
    await toggle.click();
    await page.waitForSelector("#syMsg:not(:empty)");
    if (await toggle.getAttribute("aria-pressed") !== "false") throw Error("Permiso denegado");
    await page.evaluate(() => { bridgeMock.grant = true; });
    await toggle.click();
    await page.waitForSelector('[data-activity-alerts][aria-pressed="true"]');
    await page.evaluate(async () => {
      const now = Date.now();
      bridgeMock.extra = ["walking", "cycling", "running"].map((workoutType, i) => ({
        workoutType,
        startDate: new Date(now - (5 + 15 * i) * 60000).toISOString(),
        endDate: new Date(now - (i === 2 ? 30 * 60000 : 0)).toISOString(),
      }));
      await bridgeTest.sync({ quiet: true });
      await bridgeTest.sync({ quiet: true });
    });
    if (await page.evaluate(() => bridgeTest.count() !== 5 || bridgeMock.sent.length !== 1 ||
        bridgeMock.sent[0].body !== "Ya tienes 2 actividades nuevas registradas."))
      throw Error("Duplicados, caminata corta o aviso histórico");
    await toggle.click();
    await page.waitForSelector('[data-activity-alerts][aria-pressed="false"]');
    await page.evaluate(async () => {
      const now = Date.now();
      bridgeMock.extra = [{ workoutType: "swimming", startDate: new Date(now-3600000).toISOString(), endDate: new Date(now).toISOString() }];
      await bridgeTest.sync({ quiet: true });
    });
    if (err || await page.evaluate(() => bridgeTest.count() !== 6 || bridgeMock.sent.length !== 1))
      throw Error("Avisos desactivados");
    await page.close();
  }
  await b.close();
  srv.close();
})().catch((e) => {
  console.error("Fallo en el puente simulado");
  process.exit(1);
});
