/* =====================================================================
   파일 검사 리포트 (손님이 3D 파일을 올리면 자동으로)
   - 크기 (최대 출력 범위)
   - 파일 오류: 구멍 난 메시(열린 모서리), 뒤집힌 면, 전체가 뒤집힌 법선
   - 오버행 (45°보다 더 기울어 아래를 향한 면, 바닥에 닿은 면 제외) → 서포트 필요 여부
   - 최소 벽 두께 (표면 일부를 골라 안쪽으로 광선을 쏴 반대쪽 면까지 거리 측정, 0.8mm 기준)
   ===================================================================== */
(function(){
const FD = window.FD;
const MIN_WALL = 0.8, OVERHANG_COS = Math.cos(45 * Math.PI / 180);

function checkModel(geo, maxSize){
  const t0 = performance.now();
  // 삼각형 한 배열로
  let T = 0; for (const ch of geo.chunks) T += ch.length / 9;
  const P = new Float32Array(T * 9); { let o = 0; for (const ch of geo.chunks){ P.set(ch, o); o += ch.length; } }
  const N = new Float32Array(T * 3), A = new Float32Array(T);
  let svol = 0;
  for (let t = 0; t < T; t++){
    const i = t * 9, ax = P[i], ay = P[i+1], az = P[i+2];
    const ux = P[i+3]-ax, uy = P[i+4]-ay, uz = P[i+5]-az, vx = P[i+6]-ax, vy = P[i+7]-ay, vz = P[i+8]-az;
    const nx = uy*vz-uz*vy, ny = uz*vx-ux*vz, nz = ux*vy-uy*vx, l = Math.hypot(nx, ny, nz);
    A[t] = l / 2; if (l > 0){ N[t*3] = nx/l; N[t*3+1] = ny/l; N[t*3+2] = nz/l; }
    svol += (ax*(P[i+4]*P[i+8]-P[i+5]*P[i+7]) - ay*(P[i+3]*P[i+8]-P[i+5]*P[i+6]) + az*(P[i+3]*P[i+7]-P[i+4]*P[i+6])) / 6;
  }
  const inverted = svol < 0, flip = inverted ? -1 : 1;
  const dims = [0,1,2].map(k => geo.max[k] - geo.min[k]), zmin = geo.min[2];
  const r = {tris: T, dims, size: {ok: Math.max(...dims) <= maxSize, max: maxSize}};

  // ---- 모서리 검사 (정점 용접 후 모서리마다 쓰인 횟수·방향) ----
  if (T <= 600000){
    const vid = new Map(); let nv = 0;
    const key = (x, y, z) => Math.round(x * 1000) + "," + Math.round(y * 1000) + "," + Math.round(z * 1000);
    const V = new Uint32Array(T * 3);
    for (let t = 0; t < T; t++) for (let k = 0; k < 3; k++){
      const i = t * 9 + k * 3, s = key(P[i], P[i+1], P[i+2]); let id = vid.get(s);
      if (id === undefined){ id = nv++; vid.set(s, id); } V[t*3+k] = id;
    }
    const E = new Map(), M = 4194304;         // 2^22
    let degenerate = 0;
    for (let t = 0; t < T; t++){
      const a = V[t*3], b = V[t*3+1], c = V[t*3+2];
      if (a === b || b === c || a === c){ degenerate++; continue; }
      for (const [p, q] of [[a,b],[b,c],[c,a]]){
        const k = p < q ? p * M + q : q * M + p, d = p < q ? 1 : -1, e = E.get(k);
        if (e) { e[0]++; e[1] += d; e.push(t); } else E.set(k, [1, d, t]);
      }
    }
    let open = 0, nonManifold = 0, flipped = 0;
    // 오버행 면끼리 이어진 덩어리 수 (유니온 파인드)
    const over = new Uint8Array(T), par = new Int32Array(T).map((_, i) => i);
    const find = x => { while (par[x] !== x){ par[x] = par[par[x]]; x = par[x]; } return x; };
    let overArea = 0;
    for (let t = 0; t < T; t++){
      const nz = N[t*3+2] * flip, i = t * 9, lowest = Math.min(P[i+2], P[i+5], P[i+8]);
      if (A[t] > 0 && nz < -OVERHANG_COS && lowest > zmin + 0.3){ over[t] = 1; overArea += A[t]; }
    }
    for (const e of E.values()){
      if (e[0] === 1) open++; else if (e[0] > 2) nonManifold++; else if (e[1] !== 0) flipped++;
      if (e[0] === 2 && over[e[2]] && over[e[3]]){ const x = find(e[2]), y = find(e[3]); if (x !== y) par[x] = y; }
    }
    const roots = new Set(); let regionArea = new Map();
    for (let t = 0; t < T; t++) if (over[t]){ const x = find(t); regionArea.set(x, (regionArea.get(x) || 0) + A[t]); }
    for (const [x, a] of regionArea) if (a >= 4) roots.add(x);      // 4mm² 미만의 아주 작은 조각은 무시
    r.mesh = {checked: true, open, nonManifold, flipped, inverted, degenerate};
    r.overhang = {regions: roots.size, area: overArea};
  } else r.mesh = {checked: false};

  // ---- 최소 벽 두께 (샘플) ----
  const budget = 2.5e7, samples = Math.max(30, Math.min(400, Math.floor(budget / Math.max(1, T))));
  let minWall = Infinity, measured = 0;
  const big = []; for (let t = 0; t < T; t++) if (A[t] > 0.05) big.push(t);
  const pick = big.length <= samples ? big : Array.from({length: samples}, (_, k) => big[Math.floor((k + .5) * big.length / samples)]);
  for (const t of pick){
    const i = t * 9, ox0 = (P[i]+P[i+3]+P[i+6])/3, oy0 = (P[i+1]+P[i+4]+P[i+7])/3, oz0 = (P[i+2]+P[i+5]+P[i+8])/3;
    const dx = -N[t*3]*flip, dy = -N[t*3+1]*flip, dz = -N[t*3+2]*flip;
    const ox = ox0 + dx*1e-3, oy = oy0 + dy*1e-3, oz = oz0 + dz*1e-3;
    let best = Infinity;
    for (let s = 0; s < T; s++){
      if (s === t) continue;
      const j = s * 9, e1x = P[j+3]-P[j], e1y = P[j+4]-P[j+1], e1z = P[j+5]-P[j+2], e2x = P[j+6]-P[j], e2y = P[j+7]-P[j+1], e2z = P[j+8]-P[j+2];
      const px = dy*e2z-dz*e2y, py = dz*e2x-dx*e2z, pz = dx*e2y-dy*e2x, det = e1x*px+e1y*py+e1z*pz;
      if (det > -1e-9 && det < 1e-9) continue;
      const inv = 1/det, tx = ox-P[j], ty = oy-P[j+1], tz = oz-P[j+2], u = (tx*px+ty*py+tz*pz)*inv; if (u < 0 || u > 1) continue;
      const qx = ty*e1z-tz*e1y, qy = tz*e1x-tx*e1z, qz = tx*e1y-ty*e1x, v = (dx*qx+dy*qy+dz*qz)*inv; if (v < 0 || u + v > 1) continue;
      const d = (e2x*qx+e2y*qy+e2z*qz)*inv; if (d > 1e-3 && d < best) best = d;
    }
    if (best < Infinity){ measured++; if (best < minWall) minWall = best; }
  }
  r.wall = {min: measured ? minWall : null, ok: !measured || minWall >= MIN_WALL, measured, limit: MIN_WALL};
  r.support = !!(r.overhang && r.overhang.regions);
  r.ms = Math.round(performance.now() - t0);
  return r;
}

// 화면용 리포트
FD.checkHTML = (m) => {
  if (!m || m.error) return "";
  const esc = FD.esc;
  if (!m.geo) return `<div class="fd-check"><div class="fd-check-h">📋 파일 검사 리포트</div><p class="fd-check-n">슬라이싱된 파일이라 파일 속 설정 그대로 출력해요. 모양 검사는 담당자가 직접 해요.</p></div>`;
  const c = m.check || (m.check = checkModel(m.geo, FD.settings.maxSize));
  const row = (k, sub, v, cls) => `<tr><td>${k}${sub ? ` <small>${sub}</small>` : ""}</td><td class="${cls}">${v}</td></tr>`;
  const mesh = c.mesh.checked ? (() => { const bad = [];
      if (c.mesh.open) bad.push(`열린 모서리(구멍) ${c.mesh.open}개`); if (c.mesh.nonManifold) bad.push(`겹친 모서리 ${c.mesh.nonManifold}`);
      if (c.mesh.flipped) bad.push(`뒤집힌 면 ${c.mesh.flipped}`); if (c.mesh.inverted) bad.push("전체 법선 뒤집힘");
      return bad.length ? [bad.join(" · "), "warn"] : ["오류 없음", "ok"]; })() : ["파일이 커서 생략 (담당자 확인)", ""];
  const wall = c.wall.min == null ? ["측정 안 됨 (담당자 확인)", ""] : c.wall.ok ? [`통과 (최소 약 ${c.wall.min.toFixed(1)}mm)`, "ok"] : [`얇은 곳 있음 (약 ${c.wall.min.toFixed(2)}mm)`, "warn"];
  const ov = c.overhang ? (c.overhang.regions ? [`${c.overhang.regions}곳 확인`, "warn"] : ["없음", "ok"]) : ["-", ""];
  const tips = [];
  if (!c.size.ok) tips.push(`가장 긴 변이 ${c.size.max}mm를 넘어요. 크기를 줄이거나 나눠서 올려 주세요.`);
  if (mesh[1] === "warn") tips.push("파일에 오류가 있어요. 대부분 출력 전에 자동으로 고칠 수 있고, 안 되면 연락드려요.");
  if (wall[1] === "warn") tips.push(`${c.wall.limit}mm보다 얇은 부분은 출력이 안 되거나 쉽게 부러질 수 있어요. 담당자가 확인 후 안내해요.`);
  if (c.support) tips.push("공중에 뜬 부분을 받칠 서포트를 넣어 출력하고, 떼어 낸 뒤 보내 드려요. 뗀 자리에 자국이 남을 수 있어요.");
  return `<div class="fd-check"><div class="fd-check-h">📋 파일 검사 리포트 <small>자동 검사</small></div><table>
    ${row("최소 벽 두께", `(${c.wall.limit}mm 이상)`, ...wall)}
    ${row("오버행", "(45° 넘게 기울어진 면)", ...ov)}
    ${row("서포트", "", c.support ? "필요 · 제거 후 발송" : "필요 없음", "")}
    ${row("파일 오류", "(구멍 난 메시·뒤집힌 면)", ...mesh)}
    ${row("크기", `(최대 ${c.size.max}×${c.size.max}×${c.size.max}mm)`, c.size.ok ? "출력 가능" : "범위 초과", c.size.ok ? "ok" : "warn")}
  </table>${tips.length ? `<ul class="fd-check-n">${tips.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}</div>`;
};
// 주문 내용(관리자)에 남길 글
FD.checkRows = (m) => {
  if (!m || !m.geo) return [["검사", "슬라이싱 파일 · 직접 확인"]];
  const c = m.check || (m.check = checkModel(m.geo, FD.settings.maxSize));
  return [["최소 벽 두께", c.wall.min == null ? "측정 안 됨" : `${c.wall.min.toFixed(2)}mm ${c.wall.ok ? "(통과)" : "(얇음 주의)"}`],
    ["오버행", c.overhang ? (c.overhang.regions ? `${c.overhang.regions}곳` : "없음") : "-"], ["서포트", c.support ? "필요" : "불필요"],
    ["파일 오류", !c.mesh.checked ? "생략" : [c.mesh.open && `열린 모서리 ${c.mesh.open}`, c.mesh.nonManifold && `겹친 모서리 ${c.mesh.nonManifold}`, c.mesh.flipped && `뒤집힌 면 ${c.mesh.flipped}`, c.mesh.inverted && "법선 뒤집힘"].filter(Boolean).join(", ") || "없음"],
    ["크기", c.size.ok ? "출력 가능" : "범위 초과"]];
};
// 파일 정보 아래에 리포트를 붙임
const _mi = FD.modelInfo;
FD.modelInfo = m => _mi(m) + (m && !m.error ? FD.checkHTML(m) : "");
FD.checkModel = checkModel;
})();
