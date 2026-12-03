import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const app = read('../web/app.js');
const extract = (start, end) => {
  const from = app.indexOf(start);
  const to = app.indexOf(end, from);
  if (from < 0 || to < 0) throw new Error('Rocket evaluator boundaries changed');
  return app.slice(from, to);
};
const manifest = JSON.parse(read('../index.models.js').split('window.ASTRO_FILES = ')[1].trim().replace(/;$/, ''))['parts/manifest.json'];
const parts = Object.fromEntries(manifest.parts.map(p => [p.id, p]));
const rules = manifest.missionRules;
const balance = runInNewContext(read('../web/propulsion-balance.js') + '\nASTRO_PROPULSION_BALANCE');
const pairs = role => manifest.parts.filter(p => p.specs.engineRole === role).flatMap(e =>
  manifest.parts.filter(p => p.specs.tankRole === 'stage' &&
    [...p.specs.propellants].sort().join() === [...e.specs.propellants].sort().join())
    .map(t => ({ type: 'booster', engine: e.id, tank: t.id })));
const upper = pairs('upper-stage');
function* stacks(slots, stages = []) {
  yield stages;
  if (slots) for (const stage of upper) yield* stacks(slots - 1, [...stages, stage]);
}

console.log('# Combinações propulsoras\n\n' +
  'Reproduza com `node tools/report-propulsion-combinations.mjs`. O diagnóstico executa a função de telemetria do jogo com o catálogo empacotado. ' +
  'As tabelas mostram a montagem aprovada mais barata por motor de decolagem. Todos os estágios superiores ordenados e ambos os jogos de aletas (além da opção sem aletas) entram na busca. ' +
  'Cada cenário usa pequenas variações de quantidade de habitats, até o limite de seis módulos.\n');
for (const difficulty of ['normal', 'hard']) {
  for (const equipped of [false, true]) {
    for (const adjusted of [false, true]) {
      const context = {
        state: { difficulty }, LV: () => ({ failures: adjusted, fuelTypes: difficulty === 'hard', dvTolerance: difficulty === 'normal' ? .2 : 0 }),
        rule: (key, fallback) => rules[key] ?? fallback,
        LANDING_MAX: () => rules.maxLandingMassKg, UPPER_TWR: () => rules.minUpperStageTwr,
        budgetOf: () => (adjusted ? 300 : rules.defaultBudgetM) * (difficulty === 'hard' ? .8 : 1),
        spec: id => ({ ...parts[id]?.specs, ...(adjusted ? balance[id] : null) }),
      };
      const metrics = runInNewContext(
        extract('  const MISSION_PHASE =', '\n  const missionFilter') +
        extract('  const sameFuel =', '\n  function setBar(') + '\nmetrics', context);
      const best = [new Map(), new Map()];
      const counts = [0, 0];
      const twoStageFamilies = new Set();
      for (const base of pairs('booster')) for (let missionModules = 1; missionModules <= 4; missionModules++) {
        for (const stages of stacks(4 - missionModules)) for (const fins of [null, 'fins-small', 'fins-large']) {
          const booster = { ...base, fins };
          const m = metrics({ booster, stages, missionModules, habitatId: 'service-habitat-mars',
            habitat: equipped ? ['power-rosa-solar', 'cabin-storm-shelter'] : ['power-rosa-solar'],
            cabin: equipped ? ['cabin-orion-cockpit'] : [] });
          if (!m.orbit || m.stack.some(s => !s.ready) || m.twr < rules.minSafeLiftoffTwr ||
              m.cost > m.budget || m.gen < m.draw || !m.landingOk) continue;
          if (m.marsOk && m.refuelStage?.key === 'stage-0' && stages.length === 1 &&
              missionModules === 1 && fins === 'fins-small') twoStageFamilies.add(base.engine);
          for (const goal of m.marsOk ? [0, 1] : [0]) {
            counts[goal]++;
            if ((best[goal].get(base.engine)?.m.cost ?? Infinity) > m.cost) {
              best[goal].set(base.engine, { m, booster, stages, missionModules });
            }
          }
        }
      }
      if (adjusted && equipped && twoStageFamilies.size < 3) {
        throw new Error(`Expected three complete two-stage families in ${difficulty}`);
      }
      console.log(`## ${difficulty === 'hard' ? 'Difícil' : 'Normal'} · ${equipped ? 'equipada' : 'mínima'} · ${adjusted ? 'depois' : 'antes'}\n`);
      console.log(`Órbita: ${counts[0]} montagens. Marte: ${counts[1]} montagens.\n`);
      console.log('| Destino | Estágios (motor + tanque) | Habitats | Aletas | Custo ($M) | TWR por estágio | Δv órbita / Marte (m/s) |\n|---|---|---:|---|---:|---|---|');
      for (const [goal, candidates] of best.entries()) for (const {m, booster, stages, missionModules} of candidates.values()) {
        const propulsion = [booster, ...stages].map(s => s.engine + ' + ' + s.tank).join(' → ');
        console.log(`| ${goal ? 'Marte' : 'Órbita'} | ${propulsion} | ${missionModules} | ${booster.fins || '—'} | ${m.cost} | ${[m.twr, ...m.stack.slice(1).map(s => s.twr)].map(n => n.toFixed(2)).join(' / ')} | ${Math.round(m.dv)} / ${Math.round(m.marsDv)} |`);
      }
      console.log();
      if (difficulty === 'hard' && equipped && adjusted) {
        if (best[0].size < 3 || best[1].size < 2) throw new Error('Propulsion variety fell below the Hard-mode target');
        console.log('### Casos de regressão\n');
        for (const [name, engine, tank, upperEngine] of [
          ['SLS com RL10', 'rs-25', 'sls-core-stage-tanks', 'rl10'],
          ['Dois estágios Starship', 'raptor', 'starship-tanks', 'raptor-vacuum'],
        ]) {
          const m = metrics({
            booster: {engine,tank,fins:'fins-small'},
            stages: [{type:'booster',engine:upperEngine,tank}],
            missionModules: 1, habitatId: 'service-habitat-mars',
            habitat: ['power-rosa-solar', 'cabin-storm-shelter'], cabin: ['cabin-orion-cockpit'],
          });
          if (m.twr >= rules.minBareLiftoffTwr || m.cost <= m.budget ||
              (upperEngine === 'rl10' && m.stack[1].issue !== 'thrust')) {
            throw new Error(`Unexpected regression result: ${name}`);
          }
          console.log(`- ${name} tem TWR de decolagem ${m.twr.toFixed(2)}, TWR superior ${m.stack[1].twr.toFixed(2)} e custa $${m.cost}M de $${m.budget}M.`);
        }
      }
    }
  }
}
