# Combinações propulsoras

Reproduza com `node tools/report-propulsion-combinations.mjs`. O diagnóstico executa a função de telemetria do jogo com o catálogo empacotado. As tabelas mostram a montagem aprovada mais barata por motor de decolagem. Todos os estágios superiores ordenados e ambos os jogos de aletas (além da opção sem aletas) entram na busca. Cada cenário usa pequenas variações de quantidade de habitats, até o limite de seis módulos.

## Normal · mínima · antes

Órbita: 38 montagens. Marte: 23 montagens.

| Destino | Estágios (motor + tanque) | Habitats | Aletas | Custo ($M) | TWR por estágio | Δv órbita / Marte (m/s) |
|---|---|---:|---|---:|---|---|
| Órbita | merlin-1d + falcon-9-stage-1-tank | 1 | — | 115.5 | 1.75 | 7535 / 7904 |
| Marte | merlin-1d + falcon-9-stage-1-tank | 1 | — | 115.5 | 1.75 | 7535 / 7904 |

## Normal · mínima · depois

Órbita: 137 montagens. Marte: 72 montagens.

| Destino | Estágios (motor + tanque) | Habitats | Aletas | Custo ($M) | TWR por estágio | Δv órbita / Marte (m/s) |
|---|---|---:|---|---:|---|---|
| Órbita | merlin-1d + falcon-9-stage-1-tank | 1 | — | 115.5 | 1.75 | 7535 / 0 |
| Órbita | raptor + starship-tanks | 1 | — | 174.5 | 1.35 | 9759 / 0 |
| Órbita | rs-25 + sls-core-stage-tanks | 1 | — | 168.5 | 1.37 | 9744 / 0 |
| Marte | merlin-1d + falcon-9-stage-1-tank → rl10 + centaur-iii-tank | 1 | — | 149.5 | 1.66 / 0.36 | 11394 / 5297 |
| Marte | raptor + starship-tanks → merlin-1d-vacuum + electron-stage-1-tank → merlin-1d-vacuum + electron-stage-1-tank | 1 | — | 208.5 | 1.33 / 3.39 / 5.69 | 12938 / 3835 |
| Marte | rs-25 + centaur-iii-tank → merlin-1d-vacuum + electron-stage-1-tank → merlin-1d-vacuum + electron-stage-1-tank → rl10 + centaur-iii-tank | 1 | — | 187.5 | 14.29 / 1.86 / 2.39 / 0.36 | 7753 / 5297 |

## Normal · equipada · antes

Órbita: 37 montagens. Marte: 22 montagens.

| Destino | Estágios (motor + tanque) | Habitats | Aletas | Custo ($M) | TWR por estágio | Δv órbita / Marte (m/s) |
|---|---|---:|---|---:|---|---|
| Órbita | merlin-1d + falcon-9-stage-1-tank | 1 | — | 132 | 1.75 | 7525 / 7893 |
| Marte | merlin-1d + falcon-9-stage-1-tank | 1 | — | 132 | 1.75 | 7525 / 7893 |

## Normal · equipada · depois

Órbita: 136 montagens. Marte: 72 montagens.

| Destino | Estágios (motor + tanque) | Habitats | Aletas | Custo ($M) | TWR por estágio | Δv órbita / Marte (m/s) |
|---|---|---:|---|---:|---|---|
| Órbita | merlin-1d + falcon-9-stage-1-tank | 1 | — | 132 | 1.75 | 7525 / 0 |
| Órbita | raptor + starship-tanks | 1 | — | 191 | 1.35 | 9755 / 0 |
| Órbita | rs-25 + sls-core-stage-tanks | 1 | — | 185 | 1.37 | 9740 / 0 |
| Marte | merlin-1d + falcon-9-stage-1-tank → rl10 + centaur-iii-tank | 1 | — | 166 | 1.65 / 0.36 | 11344 / 5254 |
| Marte | raptor + starship-tanks → merlin-1d-vacuum + electron-stage-1-tank → merlin-1d-vacuum + electron-stage-1-tank | 1 | — | 225 | 1.33 / 3.38 / 5.65 | 12900 / 3801 |
| Marte | rs-25 + centaur-iii-tank → merlin-1d-vacuum + electron-stage-1-tank → merlin-1d-vacuum + electron-stage-1-tank → rl10 + centaur-iii-tank | 1 | — | 204 | 14.28 / 1.86 / 2.38 / 0.36 | 7703 / 5254 |

## Difícil · mínima · antes

Órbita: 24 montagens. Marte: 15 montagens.

| Destino | Estágios (motor + tanque) | Habitats | Aletas | Custo ($M) | TWR por estágio | Δv órbita / Marte (m/s) |
|---|---|---:|---|---:|---|---|
| Órbita | merlin-1d + falcon-9-stage-1-tank → merlin-1d-vacuum + electron-stage-1-tank → merlin-1d-vacuum + electron-stage-1-tank | 1 | — | 149.5 | 1.66 / 3.39 / 5.69 | 9951 / 2551 |
| Marte | merlin-1d + falcon-9-stage-1-tank → rl10 + centaur-iii-tank | 1 | — | 149.5 | 1.66 / 0.36 | 11394 / 5297 |

## Difícil · mínima · depois

Órbita: 113 montagens. Marte: 45 montagens.

| Destino | Estágios (motor + tanque) | Habitats | Aletas | Custo ($M) | TWR por estágio | Δv órbita / Marte (m/s) |
|---|---|---:|---|---:|---|---|
| Órbita | merlin-1d + falcon-9-stage-1-tank → merlin-1d-vacuum + electron-stage-1-tank → merlin-1d-vacuum + electron-stage-1-tank | 1 | — | 149.5 | 1.66 / 3.39 / 5.69 | 9951 / 2551 |
| Órbita | raptor + starship-tanks | 1 | — | 174.5 | 1.35 | 9759 / 0 |
| Órbita | rs-25 + sls-core-stage-tanks | 1 | — | 168.5 | 1.37 | 9744 / 0 |
| Marte | merlin-1d + falcon-9-stage-1-tank → rl10 + centaur-iii-tank | 1 | — | 149.5 | 1.66 / 0.36 | 11394 / 5297 |
| Marte | raptor + starship-tanks → rl10 + centaur-iii-tank | 1 | — | 208.5 | 1.33 / 0.36 | 14390 / 5297 |
| Marte | rs-25 + sls-core-stage-tanks → rl10 + centaur-iii-tank | 1 | — | 202.5 | 1.34 / 0.36 | 14329 / 5297 |

## Difícil · equipada · antes

Órbita: 21 montagens. Marte: 12 montagens.

| Destino | Estágios (motor + tanque) | Habitats | Aletas | Custo ($M) | TWR por estágio | Δv órbita / Marte (m/s) |
|---|---|---:|---|---:|---|---|
| Órbita | merlin-1d + falcon-9-stage-1-tank → merlin-1d-vacuum + electron-stage-1-tank → merlin-1d-vacuum + electron-stage-1-tank | 1 | — | 166 | 1.66 / 3.38 / 5.65 | 9910 / 2523 |
| Marte | merlin-1d + falcon-9-stage-1-tank → rl10 + centaur-iii-tank | 1 | — | 166 | 1.65 / 0.36 | 11344 / 5254 |

## Difícil · equipada · depois

Órbita: 89 montagens. Marte: 29 montagens.

| Destino | Estágios (motor + tanque) | Habitats | Aletas | Custo ($M) | TWR por estágio | Δv órbita / Marte (m/s) |
|---|---|---:|---|---:|---|---|
| Órbita | merlin-1d + falcon-9-stage-1-tank → merlin-1d-vacuum + electron-stage-1-tank → merlin-1d-vacuum + electron-stage-1-tank | 1 | — | 166 | 1.66 / 3.38 / 5.65 | 9910 / 2523 |
| Órbita | raptor + starship-tanks | 1 | — | 191 | 1.35 | 9755 / 0 |
| Órbita | rs-25 + sls-core-stage-tanks | 1 | — | 185 | 1.37 | 9740 / 0 |
| Marte | merlin-1d + falcon-9-stage-1-tank → rl10 + centaur-iii-tank | 1 | — | 166 | 1.65 / 0.36 | 11344 / 5254 |
| Marte | raptor + starship-tanks → rl10 + centaur-iii-tank | 1 | — | 225 | 1.33 / 0.36 | 14343 / 5254 |
| Marte | rs-25 + sls-core-stage-tanks → rl10 + centaur-iii-tank | 1 | — | 219 | 1.34 / 0.36 | 14282 / 5254 |

### Casos de regressão

- SLS com RL10 tem TWR de decolagem 0.69, TWR superior 0.01 e custa $270M de $240M.
- Dois estágios Starship tem TWR de decolagem 0.68, TWR superior 0.49 e custa $308M de $240M.
