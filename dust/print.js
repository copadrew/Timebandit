/*
 * Rule 310 Dust Log — hard-copy printing.
 * Builds a print-only HTML layout and opens the browser's own print dialog (window.print()),
 * which works on Android Chrome, Samsung Internet, iPhone Safari and desktop browsers alike.
 * Uses the page's helpers: esc, fmtDate, fmtStamp, siteById, site, logsFor and L (DustLog).
 */
(function(){
  'use strict';

  function area(){
    let el = document.getElementById("printArea");
    if(!el){ el = document.createElement("div"); el.id = "printArea"; document.body.appendChild(el); }
    return el;
  }
  function go(html){
    area().innerHTML = html;
    // Let the browser lay out (and decode the signature images) before the dialog snapshots the page.
    setTimeout(()=>window.print(), 300);
  }
  const v = x => esc(x==null||x===""? "—" : x);
  const row = (k,val) => `<tr><th>${k}</th><td>${val}</td></tr>`;

  function head(title){
    return `<div class="p-head"><div class="p-title">${title}</div>
      <div class="p-sub">Maricopa County Rule 310 · Fugitive Dust from Dust-Generating Operations</div></div>`;
  }
  function siteRows(s){
    return row("Permit #", v(s.permitNo)) + row("Permit expires", v(s.permitExpires)) + row("Project", v(s.projectName)) +
      row("Location", v(s.address)) + row("Permittee", v(s.permittee)) + row("Disturbed acres", v(s.acres)) +
      row("Dust Control Coord.", v(s.dccName + (s.dccCert? " (#"+s.dccCert+")" : "")));
  }
  const STATEMENT = "I certify this log is a true and accurate record of the dust control measures carried out at this site on this date.";

  function logPage(s, log){
    const draft = !log.signedAt;
    let h = `<section class="p-page">${draft? `<div class="p-draft">DRAFT · NOT SIGNED</div>` : ""}
      ${head("Rule 310 Daily Dust Control Log")}
      <table class="p-kv">${row("Date", v(fmtDate(log.date)))}${siteRows(s)}
      ${row("Prepared by", v(log.preparedBy + (log.trainingNo? " (training #"+log.trainingNo+")" : "")))}</table>`;
    if(log.noWork){
      h += `<h3>Activity</h3><p>No dust-generating work this date.</p>`;
    } else {
      h += `<h3>Activity &amp; Weather</h3><table class="p-kv">
        ${row("Work done", v(log.activities))}${row("Work hours", v(log.workStart)+" – "+v(log.workEnd))}
        ${row("Weather", v(log.weather))}${row("Wind / gusts", v(log.windMph)+" mph / "+v(log.gustMph)+" mph")}
        ${row("Temp", log.tempF? esc(log.tempF)+" °F" : "—")}</table>
        <h3>Visual Inspections (Y / N / NA)</h3>
        <table class="p-grid"><thead><tr><th class="l">Control measure</th>${log.checks.map(c=>`<th>${v(c.time)}</th>`).join("")}</tr></thead><tbody>
        ${s.items.map(i=>`<tr><td class="l">${esc(i.label)}</td>${log.checks.map(c=>{ const st=c.status[i.id]||"—"; return `<td class="st ${st==="N"?"n":""}">${esc(st)}</td>`; }).join("")}</tr>`).join("")}
        </tbody></table>
        <p class="p-note">Inspectors: ${esc(log.checks.map(c=>c.time+" "+(c.inspector||"")).join("; ")||"—")}</p>`;
      const comments = [];
      log.checks.forEach(c=>Object.keys(c.comments||{}).forEach(id=>{ if(c.comments[id]) comments.push([c.time, L.itemLabel(s,id), c.comments[id]]); }));
      if(comments.length) h += `<h3>Inspection Comments</h3><table class="p-list"><tr><th>Time</th><th>Item</th><th>Comment</th></tr>
        ${comments.map(c=>`<tr><td>${v(c[0])}</td><td>${esc(c[1])}</td><td>${esc(c[2])}</td></tr>`).join("")}</table>`;
      h += `<h3>Water Applied · total ${L.totalWater(log).toLocaleString()} gal</h3>` + (log.water.length?
        `<table class="p-list"><tr><th>Time</th><th>Truck / source</th><th>Loads</th><th>Gallons</th><th>Area</th></tr>
        ${log.water.map(w=>`<tr><td>${v(w.time)}</td><td>${v(w.source)}</td><td>${v(w.loads)}</td><td>${v(w.gallons)}</td><td>${v(w.area)}</td></tr>`).join("")}</table>` : `<p>None logged.</p>`);
      if(log.suppressant.length) h += `<h3>Dust Suppressant / Stabilization</h3><table class="p-list"><tr><th>Time</th><th>Product / method</th><th>Amount</th><th>Area</th></tr>
        ${log.suppressant.map(x=>`<tr><td>${v(x.time)}</td><td>${v(x.product)}</td><td>${v(x.amount)}</td><td>${v(x.area)}</td></tr>`).join("")}</table>`;
      h += `<h3>Problems &amp; Corrective Actions</h3>` + (log.actions.length?
        `<table class="p-list"><tr><th>Found</th><th>Item / problem</th><th>What was done</th><th>Fixed</th></tr>
        ${log.actions.map(a=>`<tr><td>${v(a.foundAt)}</td><td>${a.itemId? esc(L.itemLabel(s,a.itemId))+": " : ""}${v(a.issue)}</td><td>${v(a.action)}</td><td>${v(a.fixedAt||"open")}</td></tr>`).join("")}</table>` : `<p>None.</p>`);
    }
    if(log.notes) h += `<h3>Notes</h3><p>${esc(log.notes)}</p>`;
    h += `<h3>Certification</h3><p>${STATEMENT}</p><table class="p-kv">
      ${row("Signed by", log.signedBy? esc(log.signedBy) : "<b>NOT SIGNED (draft)</b>")}${row("Signed at", v(fmtStamp(log.signedAt)))}
      ${log.signature? row("Signature", `<img class="p-sig" src="${log.signature}" alt="Signature">`) : ""}</table>`;
    if(log.amendments.length) h += `<h3>Amendments (after signing)</h3><table class="p-list"><tr><th>When</th><th>By</th><th>Note</th></tr>
      ${log.amendments.map(a=>`<tr><td>${v(fmtStamp(a.at))}</td><td>${v(a.by)}</td><td>${esc(a.note)}</td></tr>`).join("")}</table>`;
    h += `<div class="p-foot">Permit ${esc(s.permitNo)} · ${esc(log.date)} · printed ${esc(new Date().toLocaleString())}</div></section>`;
    return h;
  }

  function blankPage(s){
    const line = k => `<tr><th>${k}</th><td class="w"></td></tr>`;
    const boxes = n => Array.from({length:n},()=>`<td class="box"></td>`).join("");
    const table = (title, heads) => `<h3>${title}</h3><table class="p-list p-blank"><tr>${heads.map(x=>`<th>${x}</th>`).join("")}</tr>
      ${Array.from({length:6},()=>`<tr>${heads.map(()=>"<td></td>").join("")}</tr>`).join("")}</table>`;
    return `<section class="p-page">${head("Rule 310 Daily Dust Control Log (Paper)")}
      <table class="p-kv">${siteRows(s)}${line("Date")}${line("Prepared by / training #")}</table>
      <p class="p-check">☐ No dust-generating work today</p>
      <table class="p-kv">${line("Work done")}${line("")}${line("Work hours")}${line("Weather")}${line("Wind / gusts (mph)")}</table>
      <h3>Visual Inspections: write Y / N / NA in each box</h3>
      <table class="p-grid"><thead><tr><th class="l">Control measure</th>${Array.from({length:5},()=>`<th>Time:&nbsp;______</th>`).join("")}</tr></thead>
      <tbody>${s.items.map(i=>`<tr><td class="l">${esc(i.label)}</td>${boxes(5)}</tr>`).join("")}</tbody></table>
      <table class="p-kv">${line("Inspector initials")}</table>
      ${table("Water Applied", ["Time","Truck / source","Loads","Gallons","Area"])}
      ${table("Dust Suppressant / Stabilization", ["Time","Product / method","Amount","Area"])}
      ${table("Problems &amp; Corrective Actions", ["Found","Item / problem","What was done","Fixed"])}
      <h3>Notes</h3><table class="p-kv">${line("")}${line("")}${line("")}</table>
      <h3>Certification</h3><p>${STATEMENT}</p>
      <table class="p-kv">${line("Name")}${line("Signature")}${line("Date / time signed")}</table>
      <div class="p-foot">Permit ${esc(s.permitNo)} · paper form · enter it in the app when you can, and keep the paper copy</div></section>`;
  }

  window.printLog = function(){ go(logPage(siteById(cur.siteId), cur)); };

  window.printAll = function(){
    const s = site();
    const from = prompt("Print logs FROM date (YYYY-MM-DD). Leave blank for all:", "");
    if(from===null) return;
    const to = prompt("Print logs TO date (YYYY-MM-DD). Leave blank for all:", "");
    if(to===null) return;
    const ls = logsFor(s).filter(l=>(!from||l.date>=from)&&(!to||l.date<=to)).sort((a,b)=>a.date<b.date?-1:1);
    if(!ls.length) return alert("No logs in that range.");
    const drafts = ls.filter(l=>!l.signedAt).length;
    if(drafts && !confirm(`${drafts} of ${ls.length} log(s) are unsigned drafts and will print marked "DRAFT · NOT SIGNED". Continue?`)) return;
    go(ls.map(l=>logPage(s,l)).join(""));
  };

  window.printBlank = function(){ go(blankPage(site())); };
})();
