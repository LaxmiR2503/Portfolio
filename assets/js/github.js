/* Live GitHub data. Public, unauthenticated endpoints only, so no token is
   ever shipped to the browser. Every response is cached in localStorage; if a
   request fails the last cached copy is shown, and if there is none the card
   shows an error with a retry button. Nothing here invents numbers. */
(function(){
  var CFG = (window.PORTFOLIO || {}).github;
  if(!CFG || !document.getElementById("github")) return;
  var U = CFG.username;
  var API = "https://api.github.com";
  var $ = function(id){ return document.getElementById(id); };
  var LANG = {JavaScript:"#f1e05a",HTML:"#e34c26",CSS:"#8f6bd1",Python:"#3572A5",TypeScript:"#3178c6","C#":"#178600","Jupyter Notebook":"#DA5B0B",Shell:"#89e051",PowerShell:"#5391fe"};

  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function safeUrl(u, host){ try{ var x = new URL(u); return x.protocol === "https:" && (!host || x.hostname === host || x.hostname.endsWith("." + host)) ? x.href : ""; }catch(e){ return ""; } }
  function ago(iso){
    var s = (Date.now() - new Date(iso).getTime()) / 1000, f = new Intl.RelativeTimeFormat("en", {numeric:"auto"});
    var u = [["year",31536000],["month",2592000],["week",604800],["day",86400],["hour",3600],["minute",60]];
    for(var i = 0; i < u.length; i++){ if(s >= u[i][1]) return f.format(-Math.floor(s / u[i][1]), u[i][0]); }
    return "just now";
  }

  /* fetch + cache. Resolves {data, stale, at}. Rejects with an Error whose message is user-readable. */
  function getJSON(url, key, ttlMin, force){
    var ck = "gh:" + key, hit = null;
    try{ hit = JSON.parse(localStorage.getItem(ck)); }catch(e){}
    if(hit && !force && Date.now() - hit.t < ttlMin * 60000) return Promise.resolve({data:hit.d, stale:false, at:hit.t});
    var ctl = new AbortController(), timer = setTimeout(function(){ ctl.abort(); }, 10000);
    return fetch(url, {signal:ctl.signal, headers:{Accept:"application/json"}}).then(function(r){
      clearTimeout(timer);
      if(!r.ok){ var e = new Error(r.status === 403 || r.status === 429 ? "GitHub's rate limit was reached. Try again in a few minutes." : "GitHub returned an error (" + r.status + ")."); throw e; }
      return r.json();
    }).then(function(d){
      try{ localStorage.setItem(ck, JSON.stringify({t:Date.now(), d:d})); }catch(e){}
      return {data:d, stale:false, at:Date.now()};
    }).catch(function(err){
      clearTimeout(timer);
      if(hit) return {data:hit.d, stale:true, at:hit.t};
      throw new Error(err.name === "AbortError" ? "The request timed out." : (err.message === "Failed to fetch" ? "Couldn't reach GitHub. Check your connection." : err.message));
    });
  }

  function fail(box, msg, retry){
    box.setAttribute("aria-busy", "false");
    box.innerHTML = '<div class="err">' + esc(msg) + '<button type="button">Try again</button></div>';
    box.querySelector("button").addEventListener("click", function(){ box.setAttribute("aria-busy", "true"); box.innerHTML = '<div class="skel" style="height:90px"></div>'; retry(true); });
  }
  function staleNote(r){ return r.stale ? " Showing saved data from " + ago(new Date(r.at).toISOString()) + "." : ""; }

  /* ---- profile + repositories ---- */
  var repoCache = null;
  function loadRepos(force){
    return getJSON(API + "/users/" + U + "/repos?sort=pushed&per_page=30&type=owner", "repos", CFG.cacheMinutes, force).then(function(r){
      repoCache = r; return r;
    });
  }
  function loadProfile(force){
    var box = $("ghProfile"), rbox = $("ghRepos");
    Promise.all([getJSON(API + "/users/" + U, "user", CFG.cacheMinutes, force), loadRepos(force)]).then(function(all){
      var u = all[0].data, repos = all[1].data.filter(function(r){ return !r.fork; });
      var stars = repos.reduce(function(n, r){ return n + (r.stargazers_count || 0); }, 0);
      var counts = {}; repos.forEach(function(r){ if(r.language) counts[r.language] = (counts[r.language] || 0) + 1; });
      var langs = Object.keys(counts).sort(function(a, b){ return counts[b] - counts[a]; });
      var total = langs.reduce(function(n, l){ return n + counts[l]; }, 0);
      var avatar = safeUrl(u.avatar_url, "githubusercontent.com");
      box.setAttribute("aria-busy", "false");
      box.innerHTML =
        '<div class="prof">' + (avatar ? '<img src="' + esc(avatar) + '" alt="" width="56" height="56" loading="lazy" onerror="this.onerror=null;this.src=\'assets/img/avatar.webp\'">' : "") +
        '<div><a href="' + esc(safeUrl(u.html_url, "github.com")) + '" target="_blank" rel="noopener">@' + esc(u.login) + '</a><span>On GitHub since ' + new Date(u.created_at).getFullYear() + '</span></div></div>' +
        '<div class="kv"><div><b>' + u.public_repos + '</b><small>Public repositories</small></div><div><b>' + stars + '</b><small>Stars received</small></div>' +
        '<div><b>' + u.followers + '</b><small>Followers</small></div><div><b>' + u.following + '</b><small>Following</small></div></div>' +
        (total ? '<div class="langs" role="img" aria-label="Languages by repository count">' + langs.map(function(l){ return '<i style="width:' + (counts[l] / total * 100) + '%;background:' + (LANG[l] || "#8794a8") + '"></i>'; }).join("") + '</div>' +
        '<div class="legend">' + langs.map(function(l){ return '<span style="--c:' + (LANG[l] || "#8794a8") + '">' + esc(l) + ' (' + counts[l] + ')</span>'; }).join("") + '</div>' : "");
      renderRepos(all[1]);
    }).catch(function(e){ fail(box, e.message, loadProfile); fail(rbox, e.message, loadProfile); });
  }
  function renderRepos(r){
    var box = $("ghRepos"), list = r.data.filter(function(x){ return !x.fork; }).slice(0, CFG.repoCount);
    box.setAttribute("aria-busy", "false");
    if(!list.length){ box.innerHTML = '<div class="err">No public repositories yet.</div>'; return; }
    box.innerHTML = list.map(function(x){
      var home = safeUrl(x.homepage);
      return '<a class="repo" href="' + esc(safeUrl(x.html_url, "github.com")) + '" target="_blank" rel="noopener"><b>' + esc(x.name) + '</b><p>' + esc(x.description || "No description yet.") + '</p><div class="meta">' +
        (x.language ? '<span>' + esc(x.language) + '</span>' : "") + '<span>★ ' + (x.stargazers_count || 0) + '</span><span>Updated ' + ago(x.pushed_at || x.updated_at) + '</span>' + (home ? '<span>Live demo available</span>' : "") + '</div></a>';
    }).join("") + (r.stale ? '<p class="src">' + esc(staleNote(r).trim()) + '</p>' : "");
  }

  /* ---- recent activity ---- */
  function loadFeed(force){
    var box = $("ghFeed");
    getJSON(API + "/users/" + U + "/events/public?per_page=30", "events", CFG.cacheMinutes, force).then(function(r){
      var items = [];
      r.data.forEach(function(ev){
        var repo = ev.repo && ev.repo.name ? ev.repo.name.split("/").pop() : "";
        var line = "";
        if(ev.type === "PushEvent"){
          var c = ev.payload && ev.payload.commits && ev.payload.commits[0];
          line = "Pushed to <b>" + esc(repo) + "</b>" + (c && c.message ? ": " + esc(c.message.split("\n")[0].slice(0, 90)) : "");
        } else if(ev.type === "CreateEvent" && ev.payload.ref_type === "repository"){ line = "Created repository <b>" + esc(repo) + "</b>";
        } else if(ev.type === "PullRequestEvent"){ line = "Pull request " + esc(ev.payload.action) + " in <b>" + esc(repo) + "</b>";
        } else if(ev.type === "IssuesEvent"){ line = "Issue " + esc(ev.payload.action) + " in <b>" + esc(repo) + "</b>"; }
        if(line && items.length < 5) items.push("<li>" + line + "<small>" + ago(ev.created_at) + "</small></li>");
      });
      box.setAttribute("aria-busy", "false");
      box.innerHTML = items.length ? items.join("") : '<li><div class="err">No recent public activity.</div></li>';
    }).catch(function(e){ fail(box, e.message, loadFeed); });
  }

  /* ---- contribution heatmap ---- */
  function loadHeat(force){
    var box = $("ghHeat");
    getJSON("https://github-contributions-api.jogruber.de/v4/" + U + "?y=last", "contrib", CFG.contributionsCacheMinutes, force).then(function(r){
      var days = r.data && r.data.contributions;
      if(!Array.isArray(days) || !days.length) throw new Error("The contribution service returned no data.");
      days = days.slice().sort(function(a, b){ return a.date < b.date ? -1 : 1; });
      var sum = days.reduce(function(n, d){ return n + (d.count || 0); }, 0);
      var first = new Date(days[0].date + "T00:00:00Z"), offset = first.getUTCDay(), S = 12, G = 3, left = 26, top = 18;
      var weeks = Math.ceil((days.length + offset) / 7), svg = [], lastMonth = -1;
      days.forEach(function(d, i){
        var idx = i + offset, col = Math.floor(idx / 7), row = idx % 7, dt = new Date(d.date + "T00:00:00Z");
        if(row === 0 && dt.getUTCMonth() !== lastMonth && col < weeks - 2){ lastMonth = dt.getUTCMonth(); svg.push('<text x="' + (left + col * (S + G)) + '" y="11" font-size="10" fill="currentColor" opacity=".7">' + dt.toLocaleString("en", {month:"short", timeZone:"UTC"}) + '</text>'); }
        var lv = Math.max(0, Math.min(4, d.level | 0));
        svg.push('<rect class="lv' + lv + '" x="' + (left + col * (S + G)) + '" y="' + (top + row * (S + G)) + '" width="' + S + '" height="' + S + '"><title>' + (d.count || 0) + " contribution" + (d.count === 1 ? "" : "s") + " on " + dt.toLocaleDateString("en", {month:"short", day:"numeric", year:"numeric", timeZone:"UTC"}) + '</title></rect>');
      });
      [["Mon", 1], ["Wed", 3], ["Fri", 5]].forEach(function(l){ svg.push('<text x="0" y="' + (top + l[1] * (S + G) + 10) + '" font-size="9" fill="currentColor" opacity=".7">' + l[0] + '</text>'); });
      var W = left + weeks * (S + G), H = top + 7 * (S + G);
      box.setAttribute("aria-busy", "false");
      box.innerHTML = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + sum + ' contributions in the last year">' + svg.join("") + "</svg>";
      $("ghTotal").textContent = sum + " in the last year";
      $("ghHeatNote").textContent = "Last 12 months" + (r.stale ? ". Saved data from " + ago(new Date(r.at).toISOString()) : "");
    }).catch(function(e){ fail(box, e.message + " You can still see the live graph on github.com/" + U + ".", loadHeat); });
  }

  function loadAll(){ loadProfile(); loadFeed(); loadHeat(); }
  /* Load only when the section is about to be seen, which saves API quota. */
  if("IntersectionObserver" in window){
    var io = new IntersectionObserver(function(es){ if(es[0].isIntersecting){ io.disconnect(); loadAll(); } }, {rootMargin:"500px"});
    io.observe($("github"));
  } else { loadAll(); }
})();
