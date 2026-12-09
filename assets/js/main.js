/* Interaction layer. Plain JavaScript, no build step. */
(function(){
  "use strict";
  var CFG = window.PORTFOLIO || {};
  var root = document.documentElement;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = matchMedia("(hover:hover) and (pointer:fine)").matches;
  var $ = function(id){ return document.getElementById(id); };
  var $$ = function(s, c){ return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function(v, a, b){ return Math.max(a, Math.min(b, v)); };

  /* ---------- theme (with a circular reveal where supported) ---------- */
  var netColor = {dot:"47,107,255", line:"47,107,255", hot:"15,157,143"};
  function setNetColor(){
    var dark = root.getAttribute("data-theme") === "dark";
    netColor = dark ? {dot:"107,155,255", line:"107,155,255", hot:"53,208,189"} : {dot:"47,107,255", line:"47,107,255", hot:"15,157,143"};
  }
  setNetColor();
  $("themeBtn").addEventListener("click", function(){
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    var apply = function(){ root.setAttribute("data-theme", next); try{ localStorage.setItem("theme", next); }catch(e){} setNetColor(); };
    if(document.startViewTransition && !reduce){
      var r = this.getBoundingClientRect();
      root.style.setProperty("--tx", (r.left + r.width / 2) + "px"); root.style.setProperty("--ty", (r.top + r.height / 2) + "px");
      document.startViewTransition(apply);
    } else apply();
  });

  /* ---------- navigation, progress, back to top ---------- */
  var nav = $("nav"), menuBtn = $("menuBtn"), bar = $("progress"), topBtn = $("toTop");
  menuBtn.addEventListener("click", function(){ var o = nav.classList.toggle("open"); menuBtn.setAttribute("aria-expanded", o); });
  $$("#menu a").forEach(function(a){ a.addEventListener("click", function(){ nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }); });
  document.addEventListener("keydown", function(e){ if(e.key === "Escape"){ nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); } });
  topBtn.addEventListener("click", function(){ window.scrollTo({top:0, behavior:reduce ? "auto" : "smooth"}); });

  var links = $$("#menu a"), secs = links.map(function(a){ return $(a.getAttribute("href").slice(1)); });
  var ticking = false;
  function onScroll(){
    if(ticking) return; ticking = true;
    requestAnimationFrame(function(){
      ticking = false;
      var h = root.scrollHeight - innerHeight, y = scrollY;
      bar.style.transform = "scaleX(" + (h > 0 ? y / h : 0) + ")";
      topBtn.classList.toggle("show", y > 700);
      var cur = -1; secs.forEach(function(s, i){ if(s && s.getBoundingClientRect().top <= 160) cur = i; });
      links.forEach(function(a, i){ a.setAttribute("aria-current", i === cur ? "true" : "false"); });
      timeline();
    });
  }
  addEventListener("scroll", onScroll, {passive:true}); addEventListener("resize", onScroll);

  /* ---------- experience timeline: rail fills as you scroll ---------- */
  var tl = $("tl"), tliItems = $$(".tli");
  function timeline(){
    if(!tl) return;
    var r = tl.getBoundingClientRect(), mid = innerHeight * 0.62;
    tl.style.setProperty("--p", clamp((mid - r.top) / r.height, 0, 1).toFixed(3));
    tliItems.forEach(function(it){ it.classList.toggle("on", it.getBoundingClientRect().top < mid); });
  }

  /* ---------- scroll reveals + counters ---------- */
  function countUp(n){
    var to = +n.getAttribute("data-to"), t0 = null;
    if(reduce){ n.textContent = to; return; }
    requestAnimationFrame(function step(t){ if(!t0) t0 = t; var p = clamp((t - t0) / 900, 0, 1); n.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if(p < 1) requestAnimationFrame(step); });
  }
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){
      if(!e.isIntersecting) return;
      var el = e.target; el.classList.add("in"); io.unobserve(el);
      if(el.classList.contains("tilt")) setTimeout(function(){ el.classList.remove("rv", "in"); }, 900); /* hand the transform to the tilt effect */
    });
  }, {threshold:.12, rootMargin:"0px 0px -6% 0px"});
  $$(".rv").forEach(function(el){ io.observe(el); });
  var band = document.querySelector(".band");
  new IntersectionObserver(function(es, o){ if(es[0].isIntersecting){ $$(".count", band).forEach(countUp); o.disconnect(); } }, {threshold:.4}).observe(band);

  /* ---------- clocks and availability (all from config, nothing invented) ---------- */
  var tz = CFG.timeZone || "Asia/Kolkata", tzl = CFG.timeZoneLabel || "IST";
  function tick(){
    var now = new Date();
    var t = now.toLocaleTimeString("en-IN", {timeZone:tz, hour:"numeric", minute:"2-digit", second:"2-digit", hour12:true});
    var short = now.toLocaleTimeString("en-IN", {timeZone:tz, hour:"numeric", minute:"2-digit", hour12:true});
    var d = now.toLocaleDateString("en-IN", {timeZone:tz, weekday:"long", day:"numeric", month:"long", year:"numeric"});
    $("clock").firstChild.nodeValue = t.toUpperCase(); $("tz").textContent = tzl; $("date").textContent = d;
    $("heroClock").textContent = "Pune " + short.toUpperCase() + " " + tzl;
  }
  tick(); setInterval(tick, 1000);
  var av = CFG.availability;
  if(av){
    $("avail").setAttribute("data-status", av.status || "open");
    $("availText").textContent = (CFG.location || "Pune, India") + " • " + av.label;
    $("availSide").textContent = av.label;
  }
  $("yr").textContent = new Date().getFullYear();

  /* ---------- typing effects (kept from the original site) ---------- */
  function typer(el, list, speed, hold, del){
    if(reduce){ el.textContent = list[0]; return; }
    var i = 0, c = 0, d = false;
    (function step(){
      var w = list[i]; el.textContent = w.substring(0, c);
      if(!d && c < w.length){ c++; setTimeout(step, speed); }
      else if(!d){ d = true; setTimeout(step, hold); }
      else if(c > 0){ c--; setTimeout(step, del); }
      else { d = false; i = (i + 1) % list.length; setTimeout(step, 300); }
    })();
  }
  typer($("typing"), ["Python Developer", "AI Engineer", "Generative AI & LLM Developer", "SQL & Power BI Developer"], 90, 1400, 45);
  typer($("codeline"), ['"Automating the boring stuff..."', '"Turning documents into data..."', '"Ready for my next Python role!"'], 70, 1600, 30);

  /* ---------- the hero console: a real, tiny data-cleaning demo ---------- */
  var RAW = ["Python", "SQL", null, "Power BI", "SQL", null, "Pandas"];
  var sheet = $("sheet"), out = $("out"), runBtn = $("runBtn"), runLbl = $("runLbl"), lines = $$(".ln", $("console"));
  var seen = {}, status = RAW.map(function(v){ if(v === null) return "null"; if(seen[v]) return "dup"; seen[v] = 1; return "keep"; });
  sheet.innerHTML = '<div class="sheet-h"><span>#</span><span>skill</span><span></span></div>' + RAW.map(function(v, i){
    return '<div class="srow ' + status[i] + (v === null ? " null" : "") + '"><span>' + i + '</span><span class="v">' + (v === null ? "NaN" : v) + '</span><em></em></div>';
  }).join("");
  var rows = $$(".srow", sheet), nNull = status.filter(function(s){ return s === "null"; }).length, nDup = status.filter(function(s){ return s === "dup"; }).length;
  var kept = RAW.length - nNull - nDup, timers = [];
  function later(fn, ms){ timers.push(setTimeout(fn, ms)); }
  function hot(i){ lines.forEach(function(l, k){ l.classList.toggle("hot", k === i); }); }
  function setOut(html){ out.innerHTML = html; }
  function reset(){
    timers.forEach(clearTimeout); timers = []; hot(-1);
    rows.forEach(function(r){ r.classList.remove("mark", "gone", "ok"); });
    setOut('<span class="print">&gt;&gt;&gt;</span> ready');
  }
  function finish(){
    rows.forEach(function(r, i){ if(status[i] === "keep") r.classList.add("ok"); else r.classList.add("mark", "gone"); });
    hot(-1); setOut('<b>clean</b> has ' + kept + ' of ' + RAW.length + ' rows <span class="print">(dropna removed ' + nNull + ', drop_duplicates removed ' + nDup + ')</span>');
    runLbl.textContent = "Run again"; runBtn.disabled = false;
  }
  function run(){
    reset(); runBtn.disabled = true; runLbl.textContent = "Running";
    if(reduce){ finish(); return; }
    hot(2); setOut('<span class="print">&gt;&gt;&gt;</span> read_excel("raw_data.xlsx") → ' + RAW.length + ' rows');
    later(function(){ hot(3); setOut('<span class="print">&gt;&gt;&gt;</span> dropna().drop_duplicates() ...'); rows.forEach(function(r, i){ if(status[i] !== "keep") later(function(){ r.classList.add("mark"); }, i * 160); }); }, 1100);
    later(function(){ rows.forEach(function(r, i){ r.classList.add(status[i] === "keep" ? "ok" : "gone"); }); }, 2700);
    later(finish, 3500);
  }
  runBtn.addEventListener("click", run);

  /* ---------- tech marquee ---------- */
  var icons = ["python", "microsoftsqlserver", "pandas", "numpy", "jupyter", "javascript", "typescript", "react", "nextjs", "tailwindcss", "vitejs", "electron", "nodejs", "express", "csharp", "dotnetcore", "firebase", "git", "jira", "powershell", "html5", "css3"];
  var strip = icons.map(function(n){ return '<img src="assets/icons/' + n + '.svg" alt="" width="52" height="52" loading="lazy">'; }).join("");
  $("track").innerHTML = strip + strip;

  /* ---------- project filter ---------- */
  var fb = $$("#filters button"), cards = $$(".proj");
  fb.forEach(function(b){ b.addEventListener("click", function(){
    fb.forEach(function(x){ x.setAttribute("aria-pressed", x === b); });
    var f = b.getAttribute("data-f");
    cards.forEach(function(c){ c.classList.toggle("hide", f !== "all" && c.getAttribute("data-cat") !== f); });
  }); });

  /* ---------- pointer effects: spotlight on cards, 3D tilt on project cards ---------- */
  if(finePointer){
    $$(".spot,.proj").forEach(function(c){
      c.addEventListener("pointermove", function(e){ var b = c.getBoundingClientRect(); c.style.setProperty("--mx", (e.clientX - b.left) + "px"); c.style.setProperty("--my", (e.clientY - b.top) + "px"); });
    });
    if(!reduce) cards.forEach(function(c){
      c.classList.add("spot");
      c.addEventListener("pointermove", function(e){
        var b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5;
        c.style.transform = "perspective(900px) rotateX(" + (-y * 6).toFixed(2) + "deg) rotateY(" + (x * 7).toFixed(2) + "deg) translateY(-4px)";
      });
      c.addEventListener("pointerleave", function(){ c.style.transform = ""; });
    });
  }

  /* ---------- custom cursor (desktop only, native cursor stays on form fields) ---------- */
  if(finePointer && !reduce){
    var ring = $("curRing"), dot = $("curDot"), mx = -100, my = -100, rx = -100, ry = -100;
    root.classList.add("has-cursor");
    addEventListener("pointermove", function(e){ mx = e.clientX; my = e.clientY; dot.style.transform = "translate(" + mx + "px," + my + "px)"; });
    document.addEventListener("pointerover", function(e){ ring.classList.toggle("big", !!e.target.closest("a,button,.proj,.t,.repo")); });
    document.documentElement.addEventListener("mouseleave", function(){ ring.style.opacity = 0; dot.style.opacity = 0; });
    document.documentElement.addEventListener("mouseenter", function(){ ring.style.opacity = 1; dot.style.opacity = 1; });
    (function loop(){ rx += (mx - rx) * .18; ry += (my - ry) * .18; ring.style.transform = "translate(" + rx + "px," + ry + "px)"; requestAnimationFrame(loop); })();
  }

  /* ---------- hero network, limited to the hero and paused off screen ---------- */
  (function(){
    var hero = $("home"), cv = $("net"), ctx = cv.getContext("2d"), pts = [], W = 0, H = 0, DPR = Math.min(devicePixelRatio || 1, 2), run = false, m = {x:null, y:null};
    function size(){
      W = hero.clientWidth; H = hero.clientHeight; cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      var n = Math.floor(W * H / (W < 700 ? 24000 : 15000)); pts = [];
      for(var i = 0; i < n; i++) pts.push({x:Math.random() * W, y:Math.random() * H, vx:(Math.random() - .5) * .3, vy:(Math.random() - .5) * .3, r:Math.random() * 1.5 + .7});
    }
    function frame(){
      ctx.clearRect(0, 0, W, H); var L = W < 700 ? 95 : 125;
      for(var i = 0; i < pts.length; i++){
        var p = pts[i]; if(!reduce){ p.x += p.vx; p.y += p.vy; } if(p.x < 0 || p.x > W) p.vx *= -1; if(p.y < 0 || p.y > H) p.vy *= -1;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fillStyle = "rgba(" + netColor.dot + ",.5)"; ctx.fill();
        for(var j = i + 1; j < pts.length; j++){ var q = pts[j], dx = p.x - q.x, dy = p.y - q.y, d = Math.sqrt(dx * dx + dy * dy);
          if(d < L){ ctx.strokeStyle = "rgba(" + netColor.line + "," + (.28 * (1 - d / L)) + ")"; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); } }
        if(m.x !== null){ var ax = p.x - m.x, ay = p.y - m.y, md = Math.sqrt(ax * ax + ay * ay);
          if(md < 150){ ctx.strokeStyle = "rgba(" + netColor.hot + "," + (.5 * (1 - md / 150)) + ")"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(m.x, m.y); ctx.stroke(); } }
      }
      if(run && !reduce) requestAnimationFrame(frame);
    }
    size(); frame();
    addEventListener("resize", function(){ size(); if(reduce || !run) frame(); });
    hero.addEventListener("pointermove", function(e){ var b = cv.getBoundingClientRect(); m.x = e.clientX - b.left; m.y = e.clientY - b.top; });
    hero.addEventListener("pointerleave", function(){ m.x = m.y = null; });
    new IntersectionObserver(function(es){ var v = es[0].isIntersecting; if(v && !run){ run = true; if(!reduce) requestAnimationFrame(frame); } run = v; }, {threshold:0}).observe(hero);
  })();

  /* ---------- contact form: validation, then Formspree or the visitor's email app ---------- */
  var form = $("form"), note = $("formNote"), send = $("sendBtn");
  var rules = {
    name:function(v){ return v.trim().length >= 2 ? "" : "Enter your name."; },
    email:function(v){ return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "Enter a valid email address, like name@example.com."; },
    message:function(v){ return v.trim().length >= 10 ? "" : "Write at least 10 characters so I know how to help."; }
  };
  var ids = {name:["f-name", "e-name"], email:["f-email", "e-email"], message:["f-msg", "e-msg"]};
  function check(k){
    var inp = $(ids[k][0]), msg = rules[k](inp.value);
    $(ids[k][1]).textContent = msg; inp.setAttribute("aria-invalid", !!msg); if(msg) inp.setAttribute("aria-describedby", ids[k][1]); else inp.removeAttribute("aria-describedby");
    inp.closest(".fld").toggleAttribute("data-bad", !!msg); return !msg;
  }
  Object.keys(ids).forEach(function(k){ $(ids[k][0]).addEventListener("blur", function(){ check(k); }); $(ids[k][0]).addEventListener("input", function(){ if(this.closest(".fld").hasAttribute("data-bad")) check(k); }); });
  function say(cls, html){ note.innerHTML = '<p class="fmsg ' + cls + '">' + html + '</p>'; }
  form.addEventListener("submit", function(e){
    e.preventDefault(); note.innerHTML = "";
    var ok = Object.keys(ids).map(check).every(Boolean);
    if(!ok){ var bad = form.querySelector("[data-bad] input,[data-bad] textarea"); if(bad) bad.focus(); return; }
    if(form.elements._gotcha.value){ say("ok", "Thanks, your message was sent."); form.reset(); return; }
    var d = {name:form.elements.name.value.trim(), email:form.elements.email.value.trim(), message:form.elements.message.value.trim()};
    var contact = CFG.contact || {};
    if(contact.formEndpoint){
      send.disabled = true; send.textContent = "Sending";
      fetch(contact.formEndpoint, {method:"POST", headers:{"Content-Type":"application/json", Accept:"application/json"}, body:JSON.stringify(d)})
        .then(function(r){ if(!r.ok) throw 0; say("ok", "Thanks " + d.name.split(" ")[0].replace(/[<>&]/g, "") + ", your message was sent. I'll reply to " + d.email.replace(/[<>&]/g, "") + "."); form.reset(); })
        .catch(function(){ say("bad", "The message didn't send. Email me directly at <a href=\"mailto:" + contact.email + "\"><u>" + contact.email + "</u></a>."); })
        .then(function(){ send.disabled = false; send.textContent = "Send message"; });
    } else {
      var body = d.message + "\n\n" + d.name + "\n" + d.email;
      location.href = "mailto:" + contact.email + "?subject=" + encodeURIComponent("Portfolio message from " + d.name) + "&body=" + encodeURIComponent(body);
      say("ok", "Opening your email app with the message filled in. If nothing opens, write to <a href=\"mailto:" + contact.email + "\"><u>" + contact.email + "</u></a>.");
    }
  });

  /* ---------- resume preview ---------- */
  var dlg = $("resume"), frame = $("resumeFrame"), fallback = $("resumeFallback");
  $$("[data-open-resume]").forEach(function(b){ b.addEventListener("click", function(){
    var canEmbed = navigator.pdfViewerEnabled !== false && innerWidth > 700;
    frame.style.display = canEmbed ? "" : "none"; fallback.style.display = canEmbed ? "none" : "block";
    if(canEmbed && !frame.getAttribute("src")) frame.setAttribute("src", "resume.pdf#view=FitH");
    dlg.showModal();
  }); });
  $("resumeClose").addEventListener("click", function(){ dlg.close(); });
  dlg.addEventListener("click", function(e){ if(e.target === dlg) dlg.close(); });

  /* ---------- page entrance: curtain lifts, then the console runs once ---------- */
  var curtain = $("curtain");
  function enter(){
    curtain.classList.add("done");
    setTimeout(function(){ curtain.classList.add("gone"); }, 1200);
    setTimeout(run, reduce ? 0 : 900);
  }
  if(reduce){ curtain.classList.add("gone"); run(); } else { setTimeout(function(){ if(document.readyState === "complete") enter(); else addEventListener("load", enter, {once:true}); }, 800); }
  onScroll();
})();
