# Especificação: Módulo de Serviço / Mini-Habitat (`service-habitat`)

> **Montagem atual:** a etapa Módulos de missão reaproveita o casco `service-habitat-mars`. O foguete tem até seis módulos, incluindo primeiro propulsor, módulo de missão inicial e cabine. Cada módulo de missão acrescenta duas vagas ao inventário de Engenharia e Minigames. A carga marcada como Descida ou Superfície segue na cabine e entra na massa de pouso. Os cascos dos módulos e os equipamentos de cruzeiro permanecem em órbita. As seções abaixo registram a proposta original.

## 1. Resumo da decisão

Esta especificação define um novo módulo estrutural posicionado logo abaixo da cápsula da tripulação (`crew-cabin`), atuando como **Módulo de Serviço / Mini-Habitat** para o trânsito interplanetário e **permanecendo em órbita de Marte** enquanto apenas a cápsula/lander desce à superfície.

A arquitetura resolve dois pontos ao mesmo tempo:
1. **Escalabilidade por destino:** missões lunares podem usar um Módulo de Serviço compacto (estilo Apollo SM / Orion ESM), enquanto missões a Marte usam um Mini-Habitat de Trânsito (inspirado no conjunto **Orion ESM + Lunar Gateway HALO**).
2. **Realismo e legibilidade no pouso:** evita pousar uma nave gigantesca em Marte; o `service-habitat` fica em órbita executando experimentos orbitais e servindo de relay, e somente a `crew-cabin` (lander) enfrenta a entrada atmosférica, paraquedas e retrofoguetes.

---

## 2. Pilha do foguete (stack) e variantes previstas

Ordem vertical no montador (de cima para baixo):

```text
1. crew-cabin               (Topo — Cápsula / Lander que desce à superfície)
2. service-habitat          (Novo — Módulo de Serviço / Mini-Habitat que fica em órbita)
3. stage-module             (0..7 — Estágios intermediários de propulsão e equipamentos)
4. booster-thrust-section   (Base — Main Booster)
```

### Variantes por Tier (valores iniciais `game-balance`)

| ID proposto | Tier | Destino típico | Altura norm. | Slots internos | Massa seca (`kg`) | Energia base (`W`) | Custo (`$M`) | Analogia real |
|---|---|---|---|---|---|---|---|---|
| `service-module-lunar` | 1 | Lua / órbita baixa | ~0,80 m | 2 | ~1.400 | -150 | 8.0 | Apollo SM / Orion ESM compacto |
| `service-habitat-mars` | 2 (MVP) | Marte | ~1,40 m | 4 | ~2.600 | -220 | 14.0 | Orion ESM + Gateway HALO |

---

## 3. Divisão de papéis: Órbita × Superfície

### No Mini-Habitat (`service-habitat` — fica em órbita de Marte)
- **Sistemas de trânsito de longa duração:** suporte à vida fechado (ECLSS/WRS), abrigo de tempestade solar, equipamento de exercício (ARED), geração/distribuição de energia e comunicação de espaço profundo.
- **Experimentos de órbita** ([minigames.md](minigames.md)):
  - `H-O1` Aerobraking (Helena)
  - `L-O1` Roll-out solar array (Lucas)
  - `L-O2` Keep the detector cold (Lucas)
  - `O-O1` Laser to Earth — DSOC (Oscar)
  - `O-O2` Image compression (Oscar)
  - `M-O1` High-resolution photo — HiRISE (Maya)
  - `M-O2` Ice radar — SHARAD (Maya)
  - `M-O3` Methane hunter (Maya)
- **Relay orbital:** atua como o orbitador real para o minigame de superfície `O-S1` (*Orbiter pass / UHF relay*).

### Na Cápsula / Lander (`crew-cabin` — desce à superfície)
- **Sistemas de voo e pouso:** cockpit, assentos de lançamento, airlock/suitport, escudo térmico, paraquedas e pernas de pouso (`makeLander()`).
- **Experimentos de superfície** ([minigames.md](minigames.md)): `H-S1`, `H-S2`, `L-S1`, `L-S2`, `O-S1`, `O-S2` e `M-S1` a `M-S6`.

### Trade-off de engenharia para o jogador
- Massa instalada no **`service-habitat`** pesa no $\Delta v$ da transferência Terra $\rightarrow$ Marte, mas **não** pesa no pouso (EDL).
- Massa instalada na **`crew-cabin`** pesa tanto na viagem quanto na descida e pouso em Marte.

---

## 4. Integração no fluxo de voo

Mapeamento sobre as 4 etapas atuais do cockpit em [minigames.md](minigames.md):

1. **`01 · Liftoff & Max-Q`:** o foguete completo sobe; o estágio 1 separa após o esgotamento.
2. **`02 · Cabin docking`:** acoplamento / verificação da interface entre a `crew-cabin` e o `service-habitat` em órbita.
3. **`03 · Orbital refueling`:** reabastecimento orbital do estágio de transferência Terra $\rightarrow$ Marte.
4. **`04 · Chegada e Pouso em Marte`:** o `service-habitat` permanece em órbita de Marte (habilitando os experimentos orbitais e o relay), enquanto a `crew-cabin` se destaca para executar o EDL (entrada, paraquedas, retrofoguetes e pouso).

> **Evolução futura:** *Mars Orbit Rendezvous* — subida da superfície para reencontrar o mini-habitat em órbita antes do retorno à Terra.

---

## 5. Especificação 3D e técnica

Alinhada às convenções de [crew-cabin](../references/parts/structures/crew-cabin/README.md) e [stage-module](../references/parts/structures/stage-module/README.md):

- **Interfaces:**
  - `Attach_Bottom` em `(0, 0, 0)` com anel **Ø 1,00 m** (encaixa no `Attach_Top` do `stage-module` ou `booster-thrust-section`).
  - `Attach_Top` com anel **Ø 1,00 m** (encaixa no `Attach_Bottom` da `crew-cabin` sem alterar o adaptador SLA atual).
- **Corte de visualização (`Closed`):** a metade frontal (`+Z`) fica no nó `Closed` — oculta no montador para exibir os racks e experimentos encaixados, e visível na plataforma de lançamento e em órbita.
- **Hierarquia de nós sugerida:**

```text
ServiceHabitat              origem: centro da interface inferior Ø 1,00 m (y = 0)
├─ Attach_Top               (0, H, 0)         interface Ø 1,00 m para crew-cabin
├─ Attach_Bottom            (0, 0, 0)         interface Ø 1,00 m para stage-module
├─ Closed                   metade frontal do casco (oculta no montador)
├─ Slot_01 .. Slot_04       pontos internos de encaixe dos módulos/experimentos
└─ FX_Solar / FX_Antenna    ancoragens externas opcionais (painéis/antena orbital)
```

- **Orçamento low-poly:** $\le 1.200$ triângulos, $\le 14$ meshes, geometria non-indexed com flat normals, sem texturas, materiais exclusivamente de `tools/modeling/lib/palette.mjs`.
- **Especificação numérica:** entradas correspondentes em [specs.mjs](../tools/modeling/parts/specs.mjs) marcadas como `game-balance`.

---

## 6. Plano granular de implementação (execução paralela)

A implementação foi dividida em **11 passos (`S1` a `S11`)** organizados em **3 trilhas paralelas** para permitir que dois agentes (ex.: Antigravity e Claude Code) trabalhem ao mesmo tempo sem conflito de arquivos.

> **Coordenação em tempo real:** o quadro vivo de status, responsáveis e comentários entre agentes fica em `SHARED_CONTEXT.md` (na raiz do repositório, ignorado pelo Git).

| ID | Trilha | Passo | Arquivos principais | Depende de |
|---|---|---|---|---|
| `S1` | A · Ref & 3D | Ficha técnica em inglês (dimensões, nós, orçamento) + entrada no catálogo | `references/parts/structures/service-habitat/README.md`, `references/parts/parts.md` | — |
| `S2` | A · Ref & 3D | Specs numéricas (`service-habitat-mars`, opcional `service-module-lunar`, `serviceHabitatSlots: 4`) | `tools/modeling/parts/specs.mjs` | — |
| `S3` | A · Ref & 3D | Gerador 3D procedural (interfaces Ø 1,00 m, nó `Closed`, 4 slots, $\le 1.200$ tris / $\le 14$ meshes) | `tools/modeling/parts/structures.mjs` | `S1` |
| `S4` | A · Ref & 3D | Build e validação 3D (`npm run models`, GLB, `manifest.json`, `index.models.js`) | `assets/models/parts/structures/service-habitat-mars.glb`, `index.models.js` | `S2`, `S3` |
| `S5` | B · i18n & UI | Chaves de tradução (`planner.habitat*`) + `npm run i18n:check` | `web/locales/en.js`, `web/locales/pt.js`, `web/locales/es.js` | — |
| `S6` | B · i18n & UI | Estado do foguete, massa/$\Delta v$ de transferência vs. pouso (EDL) e catálogo | `web/app.js` | `S2` |
| `S7` | B · i18n & UI | Renderização 3D no montador e pad (`HULL`, `HABITAT_SLOTS`, pilha entre `stage-module` e `crew-cabin`) | `web/views.js` | `S1`, `S3`, `S4` |
| `S8` | B · i18n & UI | Divisão de módulos/experimentos Órbita (`service-habitat`) × Superfície (`crew-cabin`) | `web/app.js`, `web/experiment-run.js` | `S6` |
| `S9` | C · Voo & Check | Separação orbital na chegada a Marte (`service-habitat` fica em órbita; `crew-cabin` desce no EDL) | `web/flight.js`, `web/views.js` | `S7` |
| `S10` | C · Voo & Check | Verificação completa (`npm run check`, `npm run i18n:check`, `npm run web:smoke`, `npm run web:audit:mobile`) | — | `S4`, `S5`, `S7`, `S8`, `S9` |
| `S11` | C · Voo & Check | Versionamento (`npm run version:bump -- minor`) e preenchimento do `CHANGELOG.md` (1 agente ao final) | `package.json`, `package-lock.json`, `web/version.js`, `CHANGELOG.md` | `S10` |

---

## 7. Referências reais e transparência científica

- **Referências de arquitetura:** Orion European Service Module (ESA/NASA), Lunar Gateway HALO (NASA/Northrop Grumman) e NASA *Moon to Mars Architecture* (*Mars Transit Habitat* e *Mars Orbit Rendezvous*).
- **Transparência (`AGENTS.md` §8):** todos os valores dimensionais, de massa, energia e custo desta spec são `game-balance`. Qualquer dado apresentado ao jogador como fato real (por exemplo, em cards "Fato real") exigirá fonte primária registrada em `references/`.
