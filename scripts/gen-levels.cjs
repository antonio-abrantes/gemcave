'use strict'
// gen-levels.cjs — Hand-crafted levels 6-10 injected into src/game/levels.ts
// Run: node scripts/gen-levels.cjs
const fs   = require('fs')
const path = require('path')

// ── Tile IDs ──────────────────────────────────────────────────────────────────
const E=0,D=1,R=2,DM=3,W=4,S=5,X=6,EM=7,RU=8,BR=9,DY=10,MC=11,LI=12,GP=13,HM=14

// ── Core helpers ──────────────────────────────────────────────────────────────
const f = (n, v) => Array(n).fill(v)
const bdr = (w) => Array(w).fill(S)
const open = (w) => { const inner = f(w-2, E); return [S, ...inner, S] }

function row(w, ...parts) {
  const inner = parts.flat()
  if (inner.length !== w-2)
    throw new Error(`row(${w}): got ${inner.length} inner tiles (need ${w-2})`)
  return [S, ...inner, S]
}

// ── Validation ─────────────────────────────────────────────────────────────────
function validate(grid, name, w, h) {
  if (grid.length !== h)
    throw new Error(`${name}: height ${grid.length} ≠ ${h}`)
  grid.forEach((r, i) => {
    if (r.length !== w)
      throw new Error(`${name} row[${i}]: width ${r.length} ≠ ${w}`)
  })
  console.log(`  ✓  ${name}  (${w}×${h})`)
}

// ═════════════════════════════════════════════════════════════════════════════
//  Level 6 — "The Vault"      44×30   inner=42
//  Layout: top 4 sealed gem vaults (blastable), mid scattered rock clusters,
//  dirt dungeon with hidden monsters, two large lower gem vaults.
// ═════════════════════════════════════════════════════════════════════════════
function makeLevel6() {
  const N=44
  const r = (...p) => row(N, ...p)

  // ── Top vaults ──────────────────────────────────────────────────────────
  // Each vault = [W]+4 tiles+[W] = 6 wide
  // inner: (3+6)*4 + 6 = 42 ✓
  const vaultWall =
    r(f(3,E),f(6,W),f(3,E),f(6,W),f(3,E),f(6,W),f(3,E),f(6,W),f(6,E))
  // Vault content: W + R E g E + W  (rock, empty, gem, empty — pushable with space)
  const vaultRow = (g) =>
    r(f(3,E),[W,R,E,g,E],[W],f(3,E),[W,R,E,g,E],[W],f(3,E),[W,R,E,g,E],[W],f(3,E),[W,R,E,g,E],[W],f(6,E))
  // Double-gem vault: W + g R g E + W  (2 gems per vault cell)
  const vaultRow2 = (gA,gB) =>
    r(f(3,E),[W,gA,R,gB,E],[W],f(3,E),[W,gA,R,gB,E],[W],f(3,E),[W,gA,R,gB,E],[W],f(3,E),[W,gA,R,gB,E],[W],f(6,E))
  // Triple-gem vault: W + g g g E + W  (3 gems per vault cell)
  const vaultRow3 = (gA,gB,gC) =>
    r(f(3,E),[W,gA,gB,gC,E],[W],f(3,E),[W,gA,gB,gC,E],[W],f(3,E),[W,gA,gB,gC,E],[W],f(3,E),[W,gA,gB,gC,E],[W],f(6,E))
  // Blast row
  const vaultBlast =
    r(f(3,E),[W,W,DY,W,W,W],f(3,E),[W,W,DY,W,W,W],f(3,E),[W,W,DY,W,W,W],f(3,E),[W,W,DY,W,W,W],f(6,E))

  // ── Mid clusters: R E g E R  surrounded by open space ───────────────────
  // f(2,E)+([R,E,g,E,R]+f(5,E))*4 = 2+(5+5)*4 = 2+40 = 42 ✓
  const midRow = (g) =>
    r(f(2,E),[R,E,g,E,R],f(5,E),[R,E,g,E,R],f(5,E),[R,E,g,E,R],f(5,E),[R,E,g,E,R],f(5,E))
  // Mid row with 3 gems per cluster: g g g E R  (gem, gem, gem, empty, rock)
  const midRow2 = (gA,gB) =>
    r(f(2,E),[gA,gB,gA,E,R],f(5,E),[gA,gB,gA,E,R],f(5,E),[gA,gB,gA,E,R],f(5,E),[gA,gB,gA,E,R],f(5,E))

  // ── Dirt dungeon ─────────────────────────────────────────────────────────
  const dirtRow = (overrides) => {
    const line = f(42, D)
    if (overrides) Object.entries(overrides).forEach(([i, v]) => { line[+i] = v })
    return row(N, line)
  }

  // ── Lower big vaults ─────────────────────────────────────────────────────
  // LCW=17, LGAP=4: 1+17+1+4+1+17+1 = 42 ✓
  const LCW=17, LGAP=4
  // lv: 5 gems per vault — W + gA E gB E DM R E gA E gB gA E R R R gB R + W = 17 ✓
  //   pos: 0=gA,2=gB,4=DM,6=E,7=gA,9=gB,10=gA,14=gB  → count carefully:
  //   [W, gA, E, gB, E, DM, R, E, gA, E, gB, gA, E, R, R, R, gB, R, W]
  //    W  g   E  g   E  DM  R  E  g   E  g   g   E  R  R  R  g   R  W  = 1+17+1=19 ✓ (6 gems)
  const lv = (gA,gB) =>
    r([W,gA,E,gB,E,DM,R,E,gA,E,gB,EM,E,R,R,R,gB,R,W],f(LGAP,E),[W,gA,E,gB,E,DM,R,E,gA,E,gB,EM,E,R,R,R,gB,R,W])
  // lv2: 6 gems per vault (mirrored, adds RU)
  const lv2 = (gA,gB) =>
    r([W,gB,E,gA,E,RU,R,E,gB,E,gA,DM,E,R,R,R,gA,R,W],f(LGAP,E),[W,gA,E,gB,E,RU,R,E,gA,E,gB,EM,E,R,R,R,gB,R,W])
  // Blast
  const lvBlast = r([W,DY],f(LCW-2,W),[W,W],f(LGAP,E),[W,DY],f(LCW-2,W),[W,W])

  return [
    bdr(N),                                              // 0
    open(N),                                             // 1
    open(N),                                             // 2
    vaultWall,                                           // 3
    vaultRow2(DM,EM),                                    // 4  2 gems per vault cell
    vaultRow(DM),                                        // 5  1 gem per vault cell
    vaultBlast,                                          // 6  ← blast
    vaultRow2(EM,RU),                                    // 7  2 gems per vault cell (ruby!)
    open(N),                                             // 8
    midRow(DM),                                          // 9  1 gem per cluster
    midRow(EM),                                          // 10 1 gem per cluster
    midRow2(DM,EM),                                      // 11 3 gems per cluster (único triple)
    midRow(DM),                                          // 12 1 gem per cluster
    midRow(RU),                                          // 13 ruby cluster
    dirtRow(),                                           // 14
    dirtRow({0:DM, 4:R, 8:DM, 12:EM, 14:DM, 18:EM, 20:R, 25:EM, 28:DM, 34:R, 38:DM, 41:EM}), // 15 gems in dirt
    dirtRow({2:HM, 12:HM, 22:MC, 32:HM}),               // 16 monsters
    dirtRow({1:DM, 4:EM, 10:EM, 15:DM, 18:DM, 22:R, 27:RU, 28:EM, 33:DM, 36:R, 40:EM, 41:DM}), // 17 gems in dirt
    dirtRow(),                                           // 18
    open(N),                                             // 19
    open(N),                                             // 20
    lv(DM,EM),                                           // 21 6 gems per vault
    lv2(DM,EM),                                          // 22 6 gems, mirrored
    lv(EM,DM),                                           // 23 6 gems per vault
    lv2(DM,DM),                                          // 24 diamonds
    lv2(EM,DM),                                          // 25 6 gems
    lv(DM,EM),                                           // 26 6 gems per vault
    lvBlast,                                             // 27
    r(f(38,D),[X],f(3,D)),                              // 28  EXIT hidden in dirt (escavar para achar)
    bdr(N),                                              // 29
  ]
}

// ═════════════════════════════════════════════════════════════════════════════
//  Level 7 — "Sealed Chambers"  46×32  inner=44
//  Two sections of paired sealed rooms; each room is rock-walled with gems.
//  Bottom section has bigger chambers. Hidden monsters in middle open area.
// ═════════════════════════════════════════════════════════════════════════════
function makeLevel7() {
  const N=46
  const r = (...p) => row(N, ...p)

  // CW=16, GAP=8: 1+16+1+8+1+16+1 = 44 ✓
  const CW=16, GAP=8
  // Solid walls
  const ch = (g) => r([W],f(CW,g),[W],f(GAP,E),[W],f(CW,g),[W])
  // 1-gem mix: R E R E R E R g R E R E R E R E  (8R, 7E, 1gem = 16 ✓)
  const chMix = (g) => {
    const c = [R,E,R,E,R,E,R,g,R,E,R,E,R,E,R,E]  // 16 tiles
    return r([W],...c,[W],f(GAP,E),[W],...c,[W])
  }
  // 2-gem mix: R E R gA R E R E R gB R E R E R E  (8R, 6E, 2gem = 16 ✓)
  const chMix2 = (gA,gB) => {
    const c = [R,E,R,gA,R,E,R,E,R,gB,R,E,R,E,R,E]  // 16 tiles
    return r([W],...c,[W],f(GAP,E),[W],...c,[W])
  }
  // 4-gem mix: gA E gB gA R E gB E gA gB R E R E R E  (6R, 6E, 4gem = 16 ✓)
  const chMix4 = (gA,gB) => {
    const c = [gA,E,gB,gA,R,E,gB,E,gA,gB,R,E,R,E,R,E]  // 16 tiles
    return r([W],...c,[W],f(GAP,E),[W],...c,[W])
  }
  const chDY = (g) => r([W,DY],f(CW-2,g),[DY,W],f(GAP,E),[W,DY],f(CW-2,g),[DY,W])
  const topBlast = r([W,W,DY],f(CW-3,W),[W,W],f(GAP,E),[W,W,DY],f(CW-3,W),[W,W])

  // Cage: outer R walls, inside alternating R/E with 1 gem
  const cage = (g) => r([R],f(CW,g),[R],f(GAP,E),[R],f(CW,g),[R])
  // cageMix 1-gem
  const cageMix = (g) => {
    const c = [R,E,R,E,R,E,R,g,R,E,R,E,R,E,R,E]  // 16 tiles
    return r([R],...c,[R],f(GAP,E),[R],...c,[R])
  }
  // cageMix2 2-gems: R E R gA R E R E R gB R E R E R E
  const cageMix2 = (gA,gB) => {
    const c = [R,E,R,gA,R,E,R,E,R,gB,R,E,R,E,R,E]  // 16 tiles
    return r([R],...c,[R],f(GAP,E),[R],...c,[R])
  }
  // cageMix4 4-gems: gA E gB gA R E gB E gA gB R E R E R E
  const cageMix4 = (gA,gB) => {
    const c = [gA,E,gB,gA,R,E,gB,E,gA,gB,R,E,R,E,R,E]  // 16 tiles
    return r([R],...c,[R],f(GAP,E),[R],...c,[R])
  }
  const cageEM = r([R],[R,E,DM,BR,R,E,R,E,R,E,BR,DM,E,R,E,R],[R],f(GAP,E),[R],[R,E,DM,BR,R,E,R,E,R,E,BR,DM,E,R,E,R],[R])

  // BCW=14, BGAP=12: 1+14+1+12+1+14+1 = 44 ✓
  const BCW=14, BGAP=12
  const bc = (g) => r([W],f(BCW,g),[W],f(BGAP,E),[W],f(BCW,g),[W])
  // bcMix 1-gem: R E R E R E R g R E R E R E  (7R, 6E, 1gem = 14 ✓)
  const bcMix = (g) => {
    const c = [R,E,R,E,R,E,R,g,R,E,R,E,R,E]  // 14 tiles
    return r([W],...c,[W],f(BGAP,E),[W],...c,[W])
  }
  // bcMix2 2-gems: R E R gA R E R gB R E R E R E  (7R, 5E, 2gem = 14 ✓)
  const bcMix2 = (gA,gB) => {
    const c = [R,E,R,gA,R,E,R,gB,R,E,R,E,R,E]  // 14 tiles
    return r([W],...c,[W],f(BGAP,E),[W],...c,[W])
  }
  // bcMix4 4-gems: gA E gB gA R E gB gA R E R E R E  (5R, 5E, 4gem = 14 ✓)
  const bcMix4 = (gA,gB) => {
    const c = [gA,E,gB,gA,R,E,gB,gA,R,E,R,E,R,E]  // 14 tiles
    return r([W],...c,[W],f(BGAP,E),[W],...c,[W])
  }
  const botBlast = r([W,W,DY],f(BCW-3,W),[W,W],f(BGAP,E),[W,W,DY],f(BCW-3,W),[W,W])

  return [
    bdr(N),            // 0
    open(N),           // 1
    open(N),           // 2
    r(f(44,W)),        // 3
    ch(E),             // 4  empty chambers (entry)
    chMix2(DM,EM),     // 5  2 gems per chamber
    chMix(DM),         // 6  1 gem per chamber
    chDY(E),           // 7  empty + dynamite openings
    chMix2(EM,DM),     // 8  2 gems per chamber
    chMix(RU),         // 9  1 gem (ruby!) per chamber
    topBlast,          // 10
    open(N),           // 11
    cage(E),           // 12 empty cage (entry)
    cageMix2(DM,EM),   // 13 2 gems per cage
    cageMix(DM),       // 14 1 diamond per cage
    r([R],[R,E,R,BR,R,E,R,E,R,E,BR,R,E,R,E,R],[R],f(GAP,E),[R],[R,E,R,BR,R,E,R,E,R,E,BR,R,E,R,E,R],[R]),// 15
    cageEM,            // 16 R/E + gems
    r([R],[R,E,R,BR,R,E,R,E,R,E,BR,R,E,R,E,R],[R],f(GAP,E),[R],[R,E,R,BR,R,E,R,E,R,E,BR,R,E,R,E,R],[R]),// 17
    cageMix2(DM,EM),   // 18 2 gems per cage
    cageMix(RU),       // 19 1 ruby per cage
    r([MC],f(42,E),[MC]),  // 20
    ch(E),             // 21
    r(f(44,W)),        // 22
    bc(E),             // 23 empty
    bcMix2(DM,EM),     // 24 2 gems per bottom chamber
    bc(E),             // 25 empty
    bcMix2(EM,DM),     // 26 2 gems per bottom chamber
    bcMix2(DM,RU),     // 27 2 gems (ruby!) per chamber
    bc(E),             // 28 empty
    bcMix(DM),         // 29 1 gem per chamber
    botBlast,          // 30
    r(f(20,E),[X],f(23,E)),          // 31 EXIT — aberto no meio, acessível
    bdr(N),            // 32
  ]
}

// ═════════════════════════════════════════════════════════════════════════════
//  Level 8 — "Excavation Zones"  48×34  inner=46
//  Left zone and right zone separated by full-width wall barriers.
//  Blastable wall dividers, two-room lower section.
// ═════════════════════════════════════════════════════════════════════════════
function makeLevel8() {
  const N=48
  const r = (...p) => row(N, ...p)

  // ── Right zone: f(22,E) + [W] + 22 content + [W] = 22+1+22+1=46 ✓ ───────
  const zoneR = (g) => r(f(22,E),[W],f(22,g),[W])
  // 1-gem: R E R E R E R E R E g E R E R E R E R E R E  (11R, 10E, 1gem = 22 ✓)
  const zoneRmix = (g) => r(f(22,E),[W,R,E,R,E,R,E,R,E,R,E,g,E,R,E,R,E,R,E,R,E,R,E,W])
  // 2-gem: R E R gA R E R E R gB E R E R E R E R E R E R  wait, need exact 22
  // R E R gA R E R E R E gB E R E R E R E R E R E  (10R, 8E, 2gem = 22? 10+8+2=20 no)
  // R(1)E(1)R(1)gA(1)R(1)E(1)R(1)E(1)R(1)E(1)gB(1)E(1)R(1)E(1)R(1)E(1)R(1)E(1)R(1)E(1)R(1)E(1) = 22 ✓ (8R,10E,2g)? 
  // count R: pos 0,2,4,6,8,12,14,16,18,20 = 10R; E: pos 1,3,5,7,9,11,13,15,17,19,21=11E? no..
  // simpler: swap 2 of the E slots for gems
  // W + R E R E R E R gA R E gB E R E R E R E R E R E + W = 1+22+1=24 for inner zone
  // but zone is 22 tiles total for inner content (between the W brackets)
  // [R,E,R,E,R,E,R,gA,R,E,gB,E,R,E,R,E,R,E,R,E,R,E] = 22 ✓ (10R,8E,2gem)
  const zoneRmix2 = (gA,gB) => r(f(22,E),[W,R,E,R,E,R,E,R,gA,R,E,gB,E,R,E,R,E,R,E,R,E,R,E,W])
  // 5-gem: gA E gB E gA R E gB E gA E gB E R E R E R E R E R E  = 22 ✓ (5R,12E,5g)
  const zoneRmix5 = (gA,gB) => r(f(22,E),[W,gA,E,gB,E,gA,R,E,gB,E,gA,E,gB,E,R,E,R,E,R,E,R,E,R,W])
  // [W,W,DY]+f(19,W)+[W,W] = 22; full: 22E + 3+19+2 = 22+24=46 ✓
  const zoneRblast = r(f(22,E),[W,W,DY],f(19,W),[W,W])

  // ── Left zone: [W] + 22 content + [W] + f(22,E) = 1+22+1+22=46 ✓ ────────
  const zoneL = (g) => r([W],f(22,g),[W],f(22,E))
  // 1-gem
  const zoneLmix = (g) => r([W,R,E,R,E,R,E,R,E,R,E,g,E,R,E,R,E,R,E,R,E,R,E,W],f(22,E))
  // 2-gem: same pattern as zoneRmix2 mirrored
  const zoneLmix2 = (gA,gB) => r([W,R,E,R,E,R,E,R,gA,R,E,gB,E,R,E,R,E,R,E,R,E,R,E,W],f(22,E))
  // 5-gem: mirrored version of zoneRmix5
  const zoneLmix5 = (gA,gB) => r([W,gA,E,gB,E,gA,R,E,gB,E,gA,E,gB,E,R,E,R,E,R,E,R,E,R,W],f(22,E))
  const zoneLblast = r([W,W,DY],f(19,W),[W,W],f(22,E))

  // ── Two-room lower section ─────────────────────────────────────────────────
  // [W]+f(20)+[W,W]+f(20)+[W,E,E] = 1+20+2+20+3=46 ✓
  const twoRoom = (g) => r([W],f(20,g),[W,W],f(20,g),[W,E,E])
  // 1-gem per room (20 tiles): R E R E R E R E R g R E R E R E R E R E  (10R,9E,1gem=20 ✓)
  const twoMix = (g) => {
    const rm = [R,E,R,E,R,E,R,E,R,g,R,E,R,E,R,E,R,E,R,E]  // 20 ✓
    return r([W],...rm,[W,W],...rm,[W,E,E])
  }
  // 2-gem per room: R E R gA R E R E R gB R E R E R E R E R E  (10R,8E,2gem=20 ✓)
  const twoMix2 = (gA,gB) => {
    const rm = [R,E,R,gA,R,E,R,E,R,gB,R,E,R,E,R,E,R,E,R,E]  // 20 ✓
    return r([W],...rm,[W,W],...rm,[W,E,E])
  }
  // 5-gem per room: gA E gB E gA R E gB E gA E R E R E R E R E R  (5R,10E,5gem=20 ✓)
  const twoMix5 = (gA,gB) => {
    const rm = [gA,E,gB,E,gA,R,E,gB,E,gA,E,R,E,R,E,R,E,R,E,R]  // 20 ✓
    return r([W],...rm,[W,W],...rm,[W,E,E])
  }

  return [
    bdr(N),                          // 0
    open(N),                         // 1
    open(N),                         // 2
    // Right zone
    zoneR(W),                        // 3  top wall
    zoneR(E),                        // 4  open entry row
    zoneRmix5(DM,EM),                // 5  5 gems per zone
    zoneR(E),                        // 6  open row (corridor)
    zoneRmix5(EM,DM),                // 7  5 gems per zone
    zoneR(E),                        // 8  open row
    zoneRmix5(DM,RU),                // 9  5 gems (ruby!)
    zoneR(W),                        // 10 bottom wall
    zoneRblast,                      // 11 ← blast right zone wall
    // Left zone
    zoneL(W),                        // 12 top wall
    zoneL(E),                        // 13 open entry row
    zoneLmix5(DM,EM),                // 14 5 gems per zone
    zoneL(E),                        // 15 open row (corridor)
    zoneLmix5(EM,DM),                // 16 5 gems per zone
    zoneL(E),                        // 17 open row
    zoneLmix5(DM,RU),                // 18 5 gems (ruby!)
    zoneL(W),                        // 19 bottom wall
    zoneLblast,                      // 20 ← blast left zone wall
    r(f(46,W)),                      // 21 full divider wall
    open(N),                         // 22
    // Two-room lower section (rows 23-30)
    twoRoom(W),                      // 23 top walls
    twoRoom(E),                      // 24 open entry
    twoMix5(DM,EM),                  // 25 5 gems per room
    twoRoom(E),                      // 26 open row (corridor)
    twoMix5(EM,DM),                  // 27 5 gems per room
    twoRoom(E),                      // 28 open row
    twoMix5(DM,RU),                  // 29 5 gems (ruby!) per room
    twoRoom(W),                      // 30 bottom walls
    r([MC],f(21,E),[X],f(22,E),[MC]),// 31: EXIT no centro, MC nas extremidades  1+21+1+22+1=46 ✓
    open(N),                         // 32
    bdr(N),                          // 33
  ]
}

// ═════════════════════════════════════════════════════════════════════════════
//  Level 9 — "Boulder Field"  50×34  inner=48
//  Mostly empty with rock clusters holding gems. Large rock mega-zone in lower half.
// ═════════════════════════════════════════════════════════════════════════════
function makeLevel9() {
  const N=50
  const r = (...p) => row(N, ...p)

  // ── Cluster rows (inner=48) ───────────────────────────────────────────────
  // 1-gem cluster: [R,E,g,E,R,E]=6; 8×6=48 ✓  (2R,3E,1gem per cluster)
  const clusterRow = (g) =>
    r(...Array.from({length:8}, () => [R,E,g,E,R,E]).flat())
  // 2-gem cluster: [R,gA,gB,E,R,E]=6; 8×6=48 ✓  (2R,2E,2gem per cluster)
  const clusterRow2 = (gA,gB) =>
    r(...Array.from({length:8}, () => [R,gA,gB,E,R,E]).flat())

  // ── Alternating grid rows (inner=48) ─────────────────────────────────────
  const altRow = (startR) => {
    const inner = []
    for (let i = 0; i < 48; i++) inner.push(startR ? (i%2===0 ? R : E) : (i%2===0 ? E : R))
    return row(N, inner)
  }
  // Every 8th = gemA, every 4th (not 8th) = gemB, else alternating R/E
  const gemAlt = (g) => {
    const inner = []
    for (let i = 0; i < 48; i++) inner.push(i%8===0 ? g : (i%2===0 ? R : E))
    return row(N, inner)
  }
  // 2-gem alt: every 8th = gA, every 8th+4 = gB  (2 gems per 8-tile cycle)
  const gemAlt2 = (gA,gB) => {
    const inner = []
    for (let i = 0; i < 48; i++) {
      if      (i%8===0) inner.push(gA)
      else if (i%8===4) inner.push(gB)
      else              inner.push(i%2===0 ? R : E)
    }
    return row(N, inner)
  }

  // ── Linhas com rochas pushable e 1 gema por cluster (menos denso) ──────────
  // [R,E,g,E,R,E,R,E]×6 = 48 ✓  (3R, 4E, 1gem por chunk de 8)
  const sparseGem = (g) =>
    r(...Array.from({length:6}, () => [R,E,g,E,R,E,R,E]).flat())
  // BR espalhadas: [BR,E,E,E,BR,E,E,E]×6 = 48 ✓  (rochas quebráveis dropam itens)
  const brRow = () =>
    r(...Array.from({length:6}, () => [BR,E,E,E,BR,E,E,E]).flat())
  // Corredor com DY nas laterais abertas: DY em posições fixas acessíveis
  // [DY,E,E,E,R,E,E,E]×6 = 48 ✓
  const dyRow = () =>
    r(...Array.from({length:6}, () => [DY,E,E,E,R,E,E,E]).flat())
  // Misto R+E sem gems (passável): [R,E,E,R,E,E,R,E]×6 = 48 ✓
  const rockOpen = () =>
    r(...Array.from({length:6}, () => [R,E,E,R,E,E,R,E]).flat())

  return [
    // ── Topo: área aberta com clusters espalhados ─────────────────────────
    bdr(N),                          // 0
    open(N),                         // 1  entrada livre
    r(f(12,E),[DY,E,E,E],f(16,E),[DY,E,E,E],f(12,E)), // 2: DY acessíveis no topo (inner=48 ✓)
    clusterRow(DM),                  // 3  1 gem por cluster × 8
    brRow(),                         // 4  BR logo na entrada (mais difícil, dropam itens)
    clusterRow(EM),                  // 5  1 gem por cluster × 8
    brRow(),                         // 6  mais BR (quebrar para passar)
    clusterRow2(DM,EM),              // 7  2 gems por cluster × 8
    clusterRow(RU),                  // 8  ruby cluster — gem extra variada
    // ── Zona de alternância com gems ─────────────────────────────────────
    altRow(true),                    // 9  R/E alternado (densa)
    gemAlt2(DM,EM),                  // 10 2 gems por 8-ciclo (mais que antes)
    altRow(false),                   // 11 E/R alternado (densa)
    gemAlt2(EM,RU),                  // 12 2 gems por 8-ciclo (ruby!)
    // ── Parede blastável separando as duas metades ────────────────────────
    r(...Array.from({length:12}, () => [W,W,E,E]).flat()),  // 13 parede (W,W,E,E)×12
    r(...Array.from({length:8}, () => [W,W,DY,W,W,W]).flat()), // 14 blast wall
    open(N),                         // 15 corredor pós-blast
    // ── Zona inferior: DY em posições abertas (inner=48) ──────────────────
    // f(4)+[DY,E,E,E]+f(16)+[DY,E,E,E]+f(16)+[DY,E,E,E] = 4+4+16+4+16+4 = 48 ✓
    r(f(4,E),[DY,E,E,E],f(16,E),[DY,E,E,E],f(16,E),[DY,E,E,E]),        // 16
    sparseGem(DM),                   // 17  R+1gem esparso
    clusterRow(EM),                  // 18  clusters com gem (substituiu rockOpen)
    sparseGem(EM),                   // 19  R+1gem esparso
    brRow(),                         // 20  BR dropam itens
    // MC nas pontas, DY no centro: 1+22+4+20+1 = 48 ✓
    r([MC],f(22,E),[DY,E,E,E],f(20,E),[MC]),                            // 21
    // ── Zona profunda ─────────────────────────────────────────────────────
    clusterRow(DM),                  // 22  clusters com diamond
    r(...Array.from({length:6}, () => [R,E,R,R,E,R,E,R]).flat()), // 23 rochas densas empurráveis (inner=48 ✓)
    brRow(),                         // 24  BR dropam itens
    sparseGem(DM),                   // 25  diamond esparso
    r(...Array.from({length:6}, () => [R,R,E,R,E,R,R,E]).flat()), // 26 rochas densas empurráveis (inner=48 ✓)
    clusterRow2(DM,EM),              // 27  2 gems cluster
    // EXIT em linha com rochas dos lados: R bloqueando acesso lateral
    r([R,R,E,R,E,R,E,R,E,R,E,R,E,R,R,E,R,E,R,E,R,E,R,R],[X],[R,R,E,R,E,R,E,R,E,R,E,R,E,R,R,E,R,E,R,E,R,E,R]), // 28: 24+1+23=48 ✓
    r(...Array.from({length:6}, () => [R,E,R,E,R,R,E,R]).flat()), // 29 rochas empurráveis (inner=48 ✓)
    r(...Array.from({length:6}, () => [E,R,R,E,R,E,R,E]).flat()), // 30 rochas empurráveis (inner=48 ✓)
    open(N),                         // 31  corredor livre
    open(N),                         // 32  corredor livre
    bdr(N),                          // 33
  ]
}

// ═════════════════════════════════════════════════════════════════════════════
//  Level 10 — "The Labyrinth"  52×36  inner=50
//  Three-room structure with multiple wall layers. Hardest level.
//  Many monsters, lots of blasting required.
// ═════════════════════════════════════════════════════════════════════════════
function makeLevel10() {
  const N=52
  const r = (...p) => row(N, ...p)

  // ── Three-room: RA=12, RB=16, RC=16 ──────────────────────────────────────
  // [W]+f(RA)+[W,W]+f(RB)+[W,W]+f(RC)+[W] = 1+12+2+16+2+16+1=50 ✓
  const RA=12, RB=16, RC=16
  const roomWall = r([W],f(RA,W),[W,W],f(RB,W),[W,W],f(RC,W),[W])

  // Room A (12): 2-gem  R gA R E R E R gB R E R E  (6R,4E,2gem=12 ✓)
  const roomMixA  = (g)     => [R,E,R,E,R,g,R,E,R,E,R,E]            // 12 ✓
  const roomMixA2 = (gA,gB) => [R,gA,R,E,R,E,R,gB,R,E,R,E]          // 12 ✓
  // Room B (16): 2-gem  R E R gA R E R E R gB R E R E R E  (8R,6E,2gem=16 ✓)
  const roomMixB  = (g)     => [R,E,R,E,R,E,R,g,R,E,R,E,R,E,R,E]    // 16 ✓
  const roomMixB2 = (gA,gB) => [R,E,R,gA,R,E,R,E,R,gB,R,E,R,E,R,E]  // 16 ✓
  // Room C (16): 2-gem
  const roomMixC  = (g)     => [R,E,R,E,R,E,g,R,E,R,E,R,E,R,E,R]    // 16 ✓
  const roomMixC2 = (gA,gB) => [R,E,R,E,gA,R,E,R,E,gB,R,E,R,E,R,E]  // 16 ✓
  // Room com BR (rochas quebráveis): dão chance de dropar DY/vida
  const roomBR    = ()      => [BR,E,R,E,BR,E,R,E,BR,E,R,E]           // 12 ✓ Room A com BR
  const roomBRB   = ()      => [BR,E,R,E,BR,E,R,E,BR,E,R,E,BR,E,R,E] // 16 ✓ Room B com BR
  const roomOpenA = () => f(RA, E)
  const roomOpenB = () => f(RB, E)
  // 1-gem por quarto
  const rms  = (gA,gB,gC) => r([W],...roomMixA(gA),[W,W],...roomMixB(gB),[W,W],...roomMixC(gC),[W])
  // 2-gem por quarto
  const rms2 = (gA1,gA2,gB1,gB2,gC1,gC2) =>
    r([W],...roomMixA2(gA1,gA2),[W,W],...roomMixB2(gB1,gB2),[W,W],...roomMixC2(gC1,gC2),[W])
  // Quartos com BR (dropam itens)
  const rmsBR = () => r([W],...roomBR(),[W,W],...roomBRB(),[W,W],...roomBRB(),[W])
  const rmsE  = () => r([W],...roomOpenA(),[W,W],...roomOpenB(),[W,W],...roomOpenB(),[W])

  // Blast rows
  const roomBlast = r([W,W,DY],f(RA-3,W),[W,W],f(RB+2,W),[W,W,DY],f(RC-3,W),[W,W])
  const fullBlast = r(f(16,W),[DY],f(15,W),[DY],f(16,W),[DY])

  // Corredor com 2 gems por corredor — 3×corredores entre espaços abertos = 50 ✓
  // 10 + [W]+9 + [W,W]+9 + [W,W]+9 + [W] + 7 = 10+10+11+11+1+7=50 ✓
  const corridorRow2 = (gA,gB) =>
    r(f(10,E),[W],[R,gA,R,E,R,gB,R,E,R],[W,W],[R,gA,R,E,R,gB,R,E,R],[W,W],[R,gA,R,E,R,gB,R,E,R],[W],f(7,E))
  // Corredor com DY acessível — 10+10+11+11+1+7=50 ✓
  const corridorDY = () =>
    r(f(10,E),[W],[DY,E,R,E,R,E,R,E,R],[W,W],[DY,E,R,E,R,E,R,E,R],[W,W],[DY,E,R,E,R,E,R,E,R],[W],f(7,E))

  // DY acessíveis no início: 10+4+22+4+10=50 ✓
  const dyEntrance = r(f(10,E),[DY,E,E,E],f(22,E),[DY,E,E,E],f(10,E))

  return [
    bdr(N),                          // 0
    open(N),                         // 1
    dyEntrance,                      // 2  ← 2×DY em espaços abertos (fácil de pegar)
    corridorRow2(DM,EM),             // 3  2 gems por corredor × 3 = 6 gems
    rmsE(),                          // 4  open (entrada dos quartos)
    corridorRow2(EM,DM),             // 5  2 gems por corredor × 3 = 6 gems
    rmsE(),                          // 6  open
    r(f(50,W)),                      // 7  parede sólida (separador)
    open(N),                         // 8  área de respiro
    // Section A: três quartos
    roomWall,                        // 9  paredes topo
    corridorDY(),                    // 10 ← DY NA ENTRADA dos quartos (fácil de acessar!)
    rms(DM,DM,EM),                   // 11 1 gem por quarto × 3 = 3 gems
    rmsE(),                          // 12 open
    rms2(DM,EM, EM,DM, DM,EM),      // 13 2 gems por quarto × 3 = 6 gems
    rmsE(),                          // 14 open
    rmsBR(),                         // 15 ← BR em todos os quartos (dropam DY/vida)
    rms(EM,DM,RU),                   // 16 1 gem por quarto (ruby!)
    rmsE(),                          // 17 open
    roomWall,                        // 18 paredes fundo
    roomBlast,                       // 19 ← blast section A (DY na parede)
    open(N),                         // 20 área de respiro
    // Section B: três quartos
    corridorDY(),                    // 21 ← DY ANTES das paredes dos quartos
    roomWall,                        // 22 paredes topo
    rmsE(),                          // 23 open
    rms2(DM,EM, DM,EM, EM,DM),      // 24 2 gems por quarto × 3 = 6 gems
    rms(DM,EM,RU),                   // 25 +2DM+2EM+2RU extras (1 por quarto)
    rmsBR(),                         // 26 ← BR nos quartos
    rms(EM,DM,RU),                   // 27 1 gem por quarto (ruby!)
    rms(RU,DM,EM),                   // 28 +2DM+2EM+2RU extras (1 por quarto)
    roomWall,                        // 29 paredes fundo
    fullBlast,                       // 30 ← full width blast (DY acessíveis)
    open(N),                         // 31 área de respiro antes dos monstros
    r([MC],f(23,E),[HM,E,E,E],f(21,E),[MC]),  // 32: 1+23+4+21+1=50 ✓  MC nas bordas, HM no centro
    r(f(46,E),[X,E,E,E]),           // 33: EXIT  46+4=50 ✓
    open(N),                         // 34
    bdr(N),                          // 35
  ]
}

// ─── Build & validate ────────────────────────────────────────────────────────
console.log('Building levels...')
const l6  = makeLevel6()
const l7  = makeLevel7()
const l8  = makeLevel8()
const l9  = makeLevel9()
const l10 = makeLevel10()

validate(l6,  'Level  6  (The Vault)',        44, 30)
validate(l7,  'Level  7  (Sealed Chambers)',  46, 33)
validate(l8,  'Level  8  (Excavation Zones)', 48, 34)
validate(l9,  'Level  9  (Boulder Field)',    50, 34)
validate(l10, 'Level 10  (The Labyrinth)',    52, 36)

// ─── TypeScript serialization ────────────────────────────────────────────────
const TILE = {0:'E',1:'D',2:'R',3:'DM',4:'W',5:'S',6:'X',7:'EM',8:'RU',9:'BR',10:'DY',11:'MC',12:'LI',13:'GP',14:'HM'}
const tn = (v) => TILE[v] !== undefined ? TILE[v] : String(v)

function serializeGrid(grid) {
  return grid.map(row => `        [${row.map(tn).join(',')}]`).join(',\n')
}

const ALIASES = [
  '      const E=T.EMPTY,D=T.DIRT,R=T.ROCK,DM=T.DIAMOND,W=T.WALL,S=T.STEEL,X=T.EXIT,',
  '            EM=T.EMERALD,RU=T.RUBY,BR=T.BREAKABLE_ROCK,DY=T.DYNAMITE_ITEM,',
  '            MC=T.MONSTER_CAGE,LI=T.LIFE_ITEM,GP=T.GOLDEN_PICKAXE_ITEM,HM=T.HIDDEN_MONSTER',
  '      // keep all tile aliases available for future edits:',
  '      ;[E,D,R,DM,W,S,X,EM,RU,BR,DY,MC,LI,GP,HM] as const',
].join('\n')

function levelBlock(id, name, w, h, req, time, grid) {
  return [
    ``,
    `  // Level ${id}: ${name}  (${w}×${h})`,
    `  {`,
    `    id: ${id},`,
    `    name: '${name}',`,
    `    width: ${w},`,
    `    height: ${h},`,
    `    requiredDiamonds: ${req},`,
    `    timeLimit: ${time},`,
    `    grid: (() => {`,
    ALIASES,
    `      return [`,
    serializeGrid(grid) + ',',
    `      ] as T[][]`,
    `    })(),`,
    `  },`,
  ].join('\n')
}

const injection =
  '\n  // ─── HAND-CRAFTED LEVELS 6–10 ────────────────────────────────────────\n' +
  levelBlock(6,  'The Vault',        44, 30, 18, 350, l6)  + '\n' +
  levelBlock(7,  'Sealed Chambers',  46, 33, 20, 400, l7)  + '\n' +
  levelBlock(8,  'Excavation Zones', 48, 34, 22, 420, l8)  + '\n' +
  levelBlock(9,  'Boulder Field',    50, 34, 25, 380, l9)  + '\n' +
  levelBlock(10, 'The Labyrinth',    52, 36, 30, 500, l10) + '\n'

// ─── Inject into levels.ts ────────────────────────────────────────────────────
const filePath = path.join(__dirname, '..', 'src', 'game', 'levels.ts')
let src = fs.readFileSync(filePath, 'utf8')

// Remove any previously injected hand-crafted levels to avoid duplication
const prevMarker = '\n  // ─── HAND-CRAFTED LEVELS 6–10'
const prevIdx = src.indexOf(prevMarker)
if (prevIdx >= 0) {
  // Strip everything from the marker up to (but not including) the closing ] of the array
  const exportIdx0 = src.indexOf('\nexport function getLevelById')
  const beforeExport0 = src.slice(0, exportIdx0)
  const lastBracket0 = beforeExport0.lastIndexOf(']')
  src = src.slice(0, prevIdx) + src.slice(lastBracket0)
  console.log('  ↩  Removed previous injection')
}

const exportIdx = src.indexOf('\nexport function getLevelById')
if (exportIdx < 0) { console.error('ERROR: Cannot find getLevelById in levels.ts'); process.exit(1) }

const beforeExport = src.slice(0, exportIdx)
const lastBracket  = beforeExport.lastIndexOf(']')
if (lastBracket < 0) { console.error('ERROR: Cannot find closing ] of levels array'); process.exit(1) }

const newSrc = src.slice(0, lastBracket) + injection + src.slice(lastBracket)
fs.writeFileSync(filePath, newSrc, 'utf8')
console.log('\n✓  Injected into', filePath)
console.log('   New file size:', newSrc.length, 'chars /', newSrc.split('\n').length, 'lines')
