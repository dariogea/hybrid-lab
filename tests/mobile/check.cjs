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
  let fail = false;
  for (const demo of [true, false]) {
    const c = await b.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        serviceWorkers: "block",
      }),
      p = await c.newPage(),
      cdp = await c.newCDPSession(p);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await c.route("**/*", (r) =>
      r.request().url().startsWith(url)
        ? r.continue()
        : r.fulfill({ status: 200, json: [] }),
    );
    let err = 0;
    p.on("pageerror", () => err++);
    p.on("console", (m) => {
      if (m.type() === "error") err++;
    });
    await p.addInitScript(() => {
      window.stats = { lcp: 0, cls: 0, long: 0 };
      for (const type of [
        "largest-contentful-paint",
        "layout-shift",
        "longtask",
      ])
        new PerformanceObserver((a) => {
          for (let e of a.getEntries()) {
            if (type === "longtask")
              stats.long = Math.max(stats.long, e.duration);
            else if (type === "layout-shift") {
              if (!e.hadRecentInput) stats.cls += e.value;
            } else stats.lcp = Math.round(e.startTime);
          }
        }).observe({ type, buffered: true });
    });
    await p.goto(url + (demo ? "?demo=1" : ""));
    await p.waitForTimeout(6500);
    const nav = [],
      views = [],
      bad = [];
    for (const v of ["inicio", "entrenar", "metricas", "perfil", "inicio"]) {
      const a = p.locator('nav [data-v="' + v + '"]');
      if (views.length) {
        if (!demo) break;
        if (!(await a.isVisible())) throw Error("Missing link " + v);
        nav.push(
          await a.evaluate(async (el) => {
            const t = performance.now();
            el.click();
            for (let i = 0; i < 120; i++) {
              await new Promise(requestAnimationFrame);
              if (el.classList.contains("on")) {
                await new Promise(requestAnimationFrame);
                return Math.round(performance.now() - t);
              }
            }
            throw Error("navegaci?n");
          }),
        );
        await p.waitForTimeout(950);
      }
      if (views.includes(v)) break;
      views.push(v);
      if (await p.evaluate(() => document.documentElement.scrollWidth > 390))
        throw Error("overflow");
      if (views.length === 1)
        console.log("inicio", await p.evaluate(() => stats));
      if (
        demo &&
        (!(await p.locator("#demoBar").isVisible()) ||
          !(await p.locator("#v-" + v + ".on").isVisible()))
      )
        throw Error("Vista ausente " + v);
      if (!demo && !(await p.locator("#onb").isVisible()))
        throw Error("Bienvenida ausente");
    }
    const metrics = await p.evaluate(() => stats);
    console.log({ demo, metrics, nav, bytes: fs.statSync("index.html").size });
    if (demo && (!metrics.lcp || !metrics.long || nav.length !== 4))
      throw Error("Medidas incompletas");
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
    for (const v of views) {
      if (v !== "inicio") {
        await p
          .locator('nav [data-v="' + v + '"]')
          .evaluate((el) => el.click());
        await p.waitForTimeout(550);
      }
      const issues = await p.evaluate(async () =>
        (
          await axe.run({
            runOnly: {
              type: "tag",
              values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
            },
          })
        ).violations.map((x) => [
          x.id,
          x.nodes.length,
          x.nodes.slice(0, 4).map((n) => n.target),
        ]),
      );
      if (issues.length) {
        bad.push(v);
        console.log(v, JSON.stringify(issues));
      }
    }
    if (demo) {
      await p.locator('nav [data-v="inicio"]').click();
      await p.waitForSelector("#wl [data-wid]");
      const rows = p.locator("#wl [data-wid]"),
        total = parseInt(await p.locator("#sSub").innerText());
      if (!total || (await rows.count()) !== Math.min(total, 15))
        throw Error("Lista incompleta");
      for (let offset = 15; offset < total; offset += 15) {
        await p.locator("#moreSessions").click();
        if (
          !(await rows
            .nth(offset)
            .evaluate((e) => e.contains(document.activeElement)))
        )
          throw Error("Foco perdido");
      }
      if (
        (await rows.count()) !== total ||
        (await rows.evaluateAll(
          (rr) => new Set(rr.map((e) => e.dataset.wid)).size,
        )) !== total
      )
        throw Error("Sesiones duplicadas");
      await p.locator("#sF select").selectOption("run");
      if ((await p.locator("#sF select").inputValue()) !== "run")
        throw Error("Filtro");
      await p.locator('[data-aview="cal"]').click();
      await p.waitForSelector('[data-aview="cal"][aria-selected="true"]');
      const latest = await p.locator("[data-cal-last]").getAttribute("data-cal-last");
      const period = p.locator("#sP select");
      const previous = await period.inputValue();
      await period.selectOption("dates");
      await p.locator("#actStart").fill(latest);
      await p.locator("#actSingle").click();
      await p.locator("#actDates .pri").click();
      const dates = await p.locator("[data-calday]").evaluateAll(
        (days) => days.map((el) => el.dataset.calday),
      );
      if (dates.length !== 1 || dates[0] !== latest)
        throw Error("El calendario no respeta el día elegido");
      await p.locator('[data-aview="lista"]').click();
      if (!(await rows.count())) throw Error("Falta la sesión del día elegido");
      await p.locator("#dateEdit").click();
      await p.locator("#actEnd").fill("2000-01-01");
      await p.locator("#actDates .pri").click();
      await p.waitForSelector("#actError:not(:empty)");
      await p.keyboard.press("Escape");
      await p.locator("#actRange button").click();
      if ((await period.inputValue()) !== previous)
        throw Error("Se perdió el periodo original");

      await p.locator('nav [data-v="entrenar"]').click();
      await p.locator("#intervalOpen").click();
      await p.locator('[data-preset="0"]').click();
      const inputs = p.locator("#ivForm input");
      await inputs.nth(0).fill("2");
      await p.locator("#ivForm .pri").click();
      await p.locator("#ivPause").click();
      const status = p.locator("#ivStatus");
      for (const phase of ["Trabajo", "Descanso", "Trabajo"]) {
        await p.locator("#ivSkip").click();
        if (!(await status.textContent()).includes(phase))
          throw Error("Fase de intervalos incorrecta");
      }
      await p.keyboard.press("Escape");
      await p.locator("#intervalOpen").click();
      if (!(await status.textContent()).includes("2 de 2"))
        throw Error("Ronda perdida al cerrar el panel");
      await p.locator("#ivSkip").click();
      if ((await p.locator("#ivPause").textContent()) !== "Repetir")
        throw Error("Descanso inesperado tras la ronda final");
      await p.locator("#ivEnd").click();
      if ((await inputs.first().inputValue()) !== "2")
        throw Error("Preferencias de intervalos perdidas");
    }
    if (!demo) {
      p.setDefaultTimeout(10000);
      await p.addScriptTag({ path: "vendor/fflate.js" });
      const upload = async (day) => {
        const bytes = await p.evaluate((day) => {
          const start = "2026-11-" + day + " 12:00:00 +0000";
          const end = "2026-11-" + day + " 12:30:00 +0000";
          const xml = `<HealthData>
<Record type="HKQuantityTypeIdentifierStepCount" startDate="${start}" endDate="${end}" value="100" sourceName="Test"/>
<Workout workoutActivityType="HKWorkoutActivityTypeRunning" startDate="${start}" endDate="${end}" duration="30"/>
</HealthData>`;
          return [...fflate.zipSync({ "apple_health_export/export.xml": fflate.strToU8(xml) })];
        }, day);
        await p.locator("#zip").setInputFiles({
          name: "test.zip", mimeType: "application/zip", buffer: Buffer.from(bytes),
        });
      };
      await p.locator("#zip").setInputFiles({ name: "empty.zip", mimeType: "application/zip", buffer: Buffer.alloc(0) });
      await p.waitForSelector("#zipStatus:text('No se encontraron')");
      await upload("10");
      await p.waitForSelector("#wl [data-wid]");
      await p.locator("[data-sync]").click();
      await p.waitForSelector("#perfil #zip", { state: "attached" });
      for (const day of ["11", "11"]) {
        await upload(day);
        await p.waitForSelector("#zipStatus:text('Importación completada')");
      }
      await p.goto(url + "#inicio");
      await p.reload();
      await p.waitForSelector("#wl [data-wid]");
      if (await p.locator("#wl [data-wid]").count() !== 2)
        throw Error("El ZIP perdió o duplicó entrenamientos");
    }
    console.log("errores", err, "axe", bad);
    fail ||= !!(err || bad.length || (demo && views.length !== 4));
    await c.close();
  }
  await b.close();
  srv.close();
  if (fail) process.exitCode = 1;
})().catch((e) => {
  console.error(e.message.split("\n")[0]);
  process.exit(1);
});
