<style>
#slmc{--card:rgba(255,255,255,0.065);--line:rgba(255,255,255,0.14);--cyan:#6ee7ff;color:#fff;font-size:15px;line-height:1.45;border-radius:22px;padding:24px 22px;margin:0 0 22px;border:1px solid rgba(255,255,255,0.12);box-shadow:0 24px 70px rgba(0,0,0,0.5);background:radial-gradient(circle at 75% 20%,rgba(0,194,255,0.16),transparent 34%),radial-gradient(circle at 15% 85%,rgba(255,35,35,0.14),transparent 32%),linear-gradient(135deg,#02080d 0%,#061923 48%,#02080d 100%)}
#slmc *{box-sizing:border-box}
#slmc .eyebrow{display:inline-block;margin-bottom:12px;padding:7px 14px;border:1px solid rgba(0,194,255,0.55);border-radius:999px;color:var(--cyan);font-size:12px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;background:rgba(0,194,255,0.08)}
#slmc h2{margin:0 0 8px;font-size:clamp(28px,5vw,48px);line-height:.95;font-weight:900;letter-spacing:-0.045em;text-transform:uppercase}
#slmc h2 span{color:#ff2b2b}
#slmc .sub{color:rgba(255,255,255,0.84);font-size:clamp(15px,1.8vw,18px);font-weight:500;margin:0 0 16px}
#slmc .ctl{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:16px}
#slmc button,#slmc select{font-family:inherit;font-size:16px;font-weight:900;border-radius:14px;padding:0 18px;min-height:56px;border:1px solid rgba(255,255,255,0.22);background:rgba(255,255,255,0.08);color:#fff}
#slmc select option{color:#000}
#slmc button.go{background:linear-gradient(135deg,#ff2b2b,#ff6a00);border:none;flex:1 1 220px;cursor:pointer;box-shadow:0 16px 36px rgba(255,45,45,0.34);animation:slcPulse 2.5s ease-in-out infinite}
@keyframes slcPulse{0%,100%{box-shadow:0 16px 36px rgba(255,45,45,0.34)}50%{box-shadow:0 16px 52px rgba(255,45,45,0.6)}}
#slmc select{flex:1 1 160px}
#slmc select:disabled{opacity:.45}
#slmc .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}
@media(max-width:640px){#slmc{padding:20px 14px}#slmc .grid{grid-template-columns:1fr}}
#slmc .tile{min-width:0;overflow:hidden;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:16px;box-shadow:0 18px 44px rgba(0,0,0,0.3)}
#slmc .lab{font-size:12px;font-weight:900;text-transform:uppercase;letter-spacing:.12em;color:#ff4444}
#slmc .big{font-size:clamp(28px,2.6vw,38px);white-space:nowrap;line-height:1.05;font-weight:900;letter-spacing:-0.03em;margin:8px 0 2px;display:flex;align-items:center;gap:10px}
#slmc .small{color:rgba(255,255,255,0.7);font-size:13.5px;font-weight:600}
#slmc .arrow{width:34px;height:34px;flex:none;transition:transform .4s}
#slmc .where{margin:0 0 10px;font-weight:900;color:var(--cyan);text-transform:uppercase;letter-spacing:.08em;font-size:13px}
#slmc .msg{color:rgba(255,255,255,0.72);padding:6px 0;font-weight:600}
#slmc .msg b{color:#fff}
#slmc .err{color:#ff8a8a}
#slmc .rig{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:14px;background:rgba(0,194,255,0.08);border:1px solid rgba(0,194,255,0.25);border-radius:14px;padding:12px 16px;text-decoration:none !important;color:#fff !important;font-size:14.5px;font-weight:700}
#slmc .rig b{color:#ff4444;white-space:nowrap;font-weight:900}
#slmc .foot{color:rgba(255,255,255,0.55);font-size:11.5px;margin:12px 0 0}
#slmc .fc{margin:14px 0 0}
#slmc .fch{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;margin:0 0 8px}
#slmc .fch b{font-size:12px;font-weight:900;text-transform:uppercase;letter-spacing:.12em;color:#ff4444}
#slmc .fch span{font-size:12px;color:rgba(255,255,255,.6);font-weight:600}
#slmc .fcr{display:flex;gap:8px;overflow-x:auto;padding:0 0 6px;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch}
#slmc .fcd{flex:0 0 112px;scroll-snap-align:start;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px 8px;text-align:center}
#slmc .fcd.early{opacity:.6;border-style:dashed}
#slmc .fdn{font-size:12px;font-weight:900;text-transform:uppercase;letter-spacing:.08em;color:#ff4444}
#slmc .fdd{font-size:11px;color:rgba(255,255,255,.55);font-weight:700}
#slmc .fsc{font-size:30px;font-weight:900;line-height:1.1;margin:4px 0 0}
#slmc .fsl{font-size:10.5px;color:rgba(255,255,255,.5);font-weight:800;text-transform:uppercase;letter-spacing:.08em;margin:0 0 4px}
#slmc .fx{font-size:12.5px;color:rgba(255,255,255,.82);font-weight:700;white-space:nowrap}
#slmc .ffr{font-size:12px;color:#ffb020;font-weight:900;margin-top:3px}
#slmc .fce{font-size:10.5px;color:rgba(255,255,255,.5);font-weight:800;text-transform:uppercase;letter-spacing:.06em;margin-top:3px}
#slmc .fwy{font-size:11.5px;color:#ff9a7a;font-weight:800;margin-top:3px;white-space:nowrap}
#slmc .fcx{font-size:12.5px;color:rgba(255,255,255,.72);margin:0 0 8px;font-weight:600}
#slmc .fcx b{color:#7ee787}
#slmc .fcn{font-size:11.5px;color:rgba(255,255,255,.55);margin:6px 0 0}
#slmc .ban{margin:0 0 12px;padding:12px 14px;border-radius:14px;background:rgba(255,43,43,.14);border:1px solid rgba(255,43,43,.6);font-size:14.5px;font-weight:800;color:#fff}
#slmc .clb{display:flex;gap:6px;margin-top:10px}
#slmc .clb button{flex:1;min-height:40px;padding:0 6px;font-size:13.5px;border-radius:10px;cursor:pointer}
#slmc .clb button:disabled{opacity:.45}
#slmc .clq{font-size:12px;color:rgba(255,255,255,.6);font-weight:700;margin-top:8px}
#slmc .clt{font-size:12px;color:#7ee787;font-weight:700;margin-top:4px;min-height:1em}
#slmc i.sp{display:inline-block;width:15px;height:15px;border:2px solid rgba(110,231,255,.25);border-top-color:#6ee7ff;border-radius:50%;animation:slsp .8s linear infinite;vertical-align:-2px;margin-right:8px}
@keyframes slsp{to{transform:rotate(360deg)}}
#slmc .ld{padding:14px 16px;border:1px solid var(--line);border-radius:18px;background:var(--card)}
#slmc .ld ul{margin:8px 0 0;padding:0}#slmc .ld li{list-style:none;padding:3px 0;color:rgba(255,255,255,.6);font-weight:700;font-size:13.5px}#slmc .ld li.ok{color:#7ee787}
#slmc .ban small{display:block;margin-top:3px;font-size:12px;font-weight:600;color:rgba(255,255,255,.7)}
.nws{margin:0 0 12px;padding:12px 14px;border-radius:14px;background:rgba(255,176,32,.12);border:1px solid rgba(255,176,32,.6);font-size:14.5px;font-weight:800;color:#fff}.nws.sev{background:rgba(255,43,43,.14);border-color:rgba(255,43,43,.6)}.nws small{display:block;margin-top:3px;font-size:12px;font-weight:600;color:rgba(255,255,255,.7)}.nws a{color:#6ee7ff}.rank{display:block;margin:0 0 12px;font-size:14.5px;font-weight:800;color:#fff;text-decoration:none}.rank b{color:#ffb020;font-size:17px}.rank small{color:#6ee7ff;font-weight:700;margin-left:4px}
</style>
<div id="slmc">
<a class="eyebrow" id="slmc-noaa" href="https://www.weather.gov/" target="_blank" rel="noopener" style="text-decoration:none;color:var(--cyan)" onclick="if(window.gtag)gtag('event','noaa_click')">Live from NOAA ↗</a>
<h2>Beach Conditions: <span>Weather, Wind, Waves, Tides &amp; Moon</span></h2>
<p class="sub">Weather, wind, waves, water temperature, the next high and low tide and the moon phase for where you're standing, straight from NOAA.</p>
<div class="ctl">
<button class="go" id="slmc-loc" type="button">📍 Use my location</button>
<select id="slmc-st" aria-label="Pick a state"><option value="">…or pick a state</option></select>
<select id="slmc-spot" aria-label="Pick a beach" disabled><option value="">Then a beach</option></select>
<button id="slmc-map" type="button" style="flex:1 1 160px;cursor:pointer">🗺️ Pick on the map</button>
</div>
<div id="slmc-out"><p class="msg">Tap <b>Use my location</b> on the beach, or pick a state and beach.</p></div>
<p class="foot">Wind and waves: National Weather Service forecast. Wave height is the NWS marine forecast (significant wave height, shown in feet), not a surf report; shorebreak can differ. Tides: NOAA CO-OPS predictions (MLLW) at the nearest station. Water temp: nearest NOAA tide station or buoy; NOAA satellite if none is within 20 mi. Weather: NWS hourly forecast. Moon phase: calculated in your browser (dates are approximate, within about a day). Rip current risk: NWS alerts and surf zone forecast. Alert banner: every active NWS alert (flood, storm, marine, surf) for the beach's area. Water clarity: SharkLeash outlook from the last two days of waves and wind (an estimate, not a measurement), corrected by angler reports. Best window: a typical bite window (dusk, darkness and moving water around the tide change, with stronger tides near new and full moon), not a prediction. Check conditions before you fish. <span style="opacity:.5">v36</span></p>
</div>
<script src="https://sharkleashdevelopment.github.io/sharkleash-data/conditions.js?v=20261204d"></script>
