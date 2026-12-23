<p align="center"><img src="assets/logo.svg" alt="brooks-lint" width="72"></p>

# brooks-lint

[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · **Español**

![Source version](https://img.shields.io/badge/version-3.0.0-blue.svg)
![MIT](https://img.shields.io/badge/license-MIT-green.svg)

Si revisas un diff de Git, brooks-lint guía a tu agente de programación para que explique qué puede fallar, cómo reproducirlo y qué cambio propone.

**¿Debe fallar la comprobación de Codex si faltan enlaces simbólicos?**

| Código de salida real de `doctor` | Antes · `ed7d19cc` | Después · `7a330946` |
|---|---:|---:|
| Caché del complemento sin enlaces | Falla (1) | **Pasa (0)** |
| Árbol de fuentes sin enlaces | Falla (1) | Falla (1) |

[![Codex revisa la corrección de los enlaces simbólicos y se comparan los códigos de salida de la caché y la copia del repositorio](assets/brooks-review-demo-26s.gif)](https://hyhmrright.github.io/brooks-lint/demo.html)

[Vídeo HD en MP4 · 26,2 s](https://hyhmrright.github.io/brooks-lint/demo.html) · Sesión real de `$brooks-review` en chino. Codex CLI tardó 48,90 s. Se acortó la espera en la edición.

[Reproducir la revisión](docs/review-cases.md) · [Priorizar deuda técnica](docs/review-cases.md#debt) · [Instalar por herramienta](docs/getting-started.md#install-by-tool)

> **22/22 decisiones correctas en una prueba específica con Codex**
>
> Se detectaron los 11 problemas previstos sin falsas alarmas sobre ellos en los 11 controles. En 12 casos idénticos, la suma de tokens de entrada sin caché y de salida bajó un 19,6 % frente a fe73951. [Resultados por habilidad](https://github.com/hyhmrright/brooks-lint/blob/v3.0.0/docs/results-v3.md)
>
> Cada caso se ejecutó una vez. La revisión anterior también acertó los 22 objetivos. Hay variantes relacionadas y los resultados no se pueden extrapolar a otros repositorios.

Versiones publicadas: [npm](https://www.npmjs.com/package/brooks-lint) · [GitHub Releases](https://github.com/hyhmrright/brooks-lint/releases)

[Migración de 2.x a 3.0](docs/migration-v3.md) · [Migración de 1.9.1 a 2.0.0](docs/migration-v2.md)

Cinco flujos para revisión de código, arquitectura, deuda técnica, calidad de pruebas y un panel de salud, basados en catorce libros clásicos de ingeniería de software. La sexta habilidad verifica contratos explícitos de código con Lean 4.

brooks-lint reúne Agent Skills, instrucciones compartidas y pequeñas herramientas deterministas para informes. Tu agente de programación realiza el diagnóstico. No es un analizador estático ni garantiza que el modelo encuentre todos los defectos.

## Empezar con Codex

El instalador de Codex crea `~/.codex/AGENTS.md` para orientar las revisiones si no hay instrucciones previas. Con `--project` comprueba el directorio actual. Usa `--skills-only` para omitir este paso.

```bash
# Source checkout: Git + Bash
git clone https://github.com/hyhmrright/brooks-lint.git
cd brooks-lint
bash scripts/install.sh codex
```

```text
$brooks-review Review the current diff and identify supported maintainability risks.
$brooks-health Assess this repository; distinguish missing evidence from clean dimensions.
```

Esto instala el código actual en el directorio global de habilidades de Codex. Abre una sesión nueva si no aparecen. Para instalar en otro proyecto, ejecuta el script por su ruta absoluta desde ese proyecto con `codex --project`. Mantén `_shared` al mismo nivel que las habilidades. Consulta la [guía de Codex](docs/codex-setup.md).

Instala la última versión publicada con Node.js 20+: `npx brooks-lint@latest install codex`. Consulta [primeros pasos](docs/getting-started.md) para otros destinos.

npm 3.0.0 y `main` incluyen `brooks-verify`. Verify requiere Python 3, un ejecutable de confianza de Lean 4 en PATH y un directorio temporal con permisos de escritura.

## Elegir el flujo más acotado para la tarea

| Habilidad | Uso | ¿Modifica archivos? |
|---|---|---|
| `$brooks-review` | Un diff o código indicado: contrato, riesgos sustentados y un ejemplo que distinga comportamientos. | No |
| `$brooks-audit` | Dependencias, responsabilidades y límites entre módulos; incluye una guía de incorporación. | No |
| `$brooks-debt` | Clasificación de deuda de mantenimiento, prioridades y plan de pago. | No |
| `$brooks-test` | Una suite existente: fallos que sus aserciones detectan o dejan pasar. | No |
| `$brooks-health` | Evaluación abreviada de cuatro dimensiones y un panel limitado por la evidencia. | No |
| [`$brooks-verify`](docs/lean-review.md) | Contrastar un archivo fuente admitido con un contrato independiente mediante Lean 4. Devuelve una prueba reproducible, un contraejemplo certificado o el motivo por el que no pudo verificar el contrato. | No |

En proyectos nuevos, la verificación de actualizaciones de varios archivos es opcional. Para exigirla en CI, fija la versión y la invocación de la herramienta, comprueba la prueba de Lean vinculada al código fuente y ejecuta la CLI real para contrastar el código de salida, el orden de los cambios y los bytes finales. [Resultados y comandos de reproducción](docs/research/001-evidence.md).

Codex usa `$brooks-review`; los demás entornos tienen su propia sintaxis. La activación por lenguaje natural depende del entorno y del modelo. Health no sustituye cuatro auditorías exhaustivas.

## Cómo interpretar un informe

Un hallazgo retenido sigue **Síntoma → Fuente → Consecuencia → Remedio**. Las referencias a libros explican principios; no prueban el diagnóstico ni la exactitud de una atribución a un capítulo. Los comportamientos protegidos y las obligaciones sin resolver no deben generar deducciones inventadas. Se distinguen las predicciones de las comprobaciones ejecutadas.

La puntuación resume los hallazgos retenidos según la configuración; **no es una probabilidad de corrección**. Health usa un único registro para calidad de código, arquitectura, deuda y pruebas. Si se permite ejecutar herramientas, las utilidades Node calculan y finalizan el informe. Una dimensión necesaria sin evidencia decisiva es **unassessed** y bloquea la puntuación compuesta numérica. Solo PR sin diff puede ser **skipped**, redistribuyendo su peso. No hallar problemas no equivale a no haber evaluado.

La herramienta de entrega compara los bytes proporcionados con el informe finalizado y su recibo. No verifica la verdad del diagnóstico, la presentación posterior en una interfaz ni el transporte. Si no se puede ejecutar, deben declararse los límites sin inventar recibos. [Registro y contrato de herramientas](skills/brooks-health/score-ledger.md).

[† Sweep se retiró en la versión 3.0](docs/getting-started.md#sweep)

## Vocabulario de riesgos

| Código de producción | Pruebas |
|---|---|
| R1 — Sobrecarga cognitiva | T1 — Pruebas oscuras |
| R2 — Propagación de cambios | T2 — Pruebas frágiles |
| R3 — Duplicación de conocimiento | T3 — Duplicación de pruebas |
| R4 — Complejidad accidental | T4 — Abuso de mocks |
| R5 — Desorden de dependencias | T5 — Ilusión de cobertura |
| R6 — Distorsión del modelo de dominio | T6 — Desajuste arquitectónico |

## Los catorce libros

| Book | Author |
|---|---|
| *The Mythical Man-Month* | Frederick P. Brooks Jr. |
| *Code Complete* | Steve McConnell |
| *Refactoring* | Martin Fowler |
| *Clean Architecture* | Robert C. Martin |
| *Clean Code* | Robert C. Martin |
| *The Pragmatic Programmer* | Andrew Hunt & David Thomas |
| *Domain-Driven Design* | Eric Evans |
| *A Philosophy of Software Design* | John Ousterhout |
| *Software Engineering at Google* | Titus Winters, Tom Manshreck & Hyrum Wright |
| *The Art of Unit Testing* | Roy Osherove |
| *How Google Tests Software* | James Whittaker, Jason Arbon & Jeff Carollo |
| *Working Effectively with Legacy Code* | Michael Feathers |
| *xUnit Test Patterns* | Gerard Meszaros |
| *Design Patterns* | Erich Gamma, Richard Helm, Ralph Johnson & John Vlissides |

La [matriz de fuentes](skills/_shared/source-coverage.md) documenta conceptos, compromisos y protección frente a falsos positivos. Esta clasificación es una síntesis del proyecto, no una taxonomía oficial conjunta de los autores.

<a id="benchmark"></a>

## Benchmark: qué aporta cada una de las seis habilidades

Empieza con una tarea que ya necesitas resolver: una revisión con un ejemplo concreto, un diagnóstico de dependencias, un plan de deuda, una laguna en las pruebas, un informe acotado. Mostramos **las seis habilidades evaluadas**, incluidos empates y retrocesos. La utilidad del flujo y la mejora medida son afirmaciones distintas.

| Experimento | Habilidad y evidencia | Base → habilidad | Cambio observado |
|---|---|---:|---|
| E1 | [review](docs/benchmark-evidence.md#review) | 6/6 → 6/6 | Sin respuestas aprobadas adicionales |
| E1 | [audit](docs/benchmark-evidence.md#audit) | 6/6 → 6/6 | Sin respuestas aprobadas adicionales |
| E1 | [test](docs/benchmark-evidence.md#test-the-difference-and-the-correction) | 5/6 → 6/6 | **+1 respuesta aprobada**; BV5-23 |
| E2 | [debt](docs/benchmark-evidence.md#debt--older-case-only-baseline) | 11/15 → 12/15 | **+1 respuesta completa y respaldada**; base antigua |
| E3 | [health](docs/benchmark-evidence.md#health--adverse-result-remains-visible) | 15/18 → 10/18 | **−5 respuestas aprobadas**; abstención excesiva |
| E3 | [sweep †](docs/benchmark-evidence.md#sweep--advantage-limited-to-one-family) | 15/18 → 18/18 | **+3 respuestas aprobadas**; repeticiones de una familia |

**Compara dentro de cada experimento, sin clasificar entre filas.** E1: lista genérica frente a instrucciones enfocadas, seis casos por habilidad y una respuesta por grupo. E2: base antigua con solo el caso frente a instrucciones, cinco casos de debt con tres repeticiones; cuenta respuestas completas y respaldadas, no las aprobaciones principales de E1. E3: lista genérica frente a instrucciones completas en la campaña de 72 respuestas de health/sweep, 18 por habilidad y grupo. La ventaja de sweep se limita a una familia de selección por prioridad. Las correcciones posteriores de health tienen cobertura offline, pero **no una comparación de eficacia posterior completada**. No se pueden sumar como precisión global ni como clasificación de las seis habilidades.

**E1** — Modelo seleccionado por CLI: `gpt-6.1-terra / low`; 18 casos × dos grupos = **36 respuestas**, una por caso y grupo. Las filas E1 cuentan aprobaciones de comportamiento tras la revisión offline: deben cumplirse los cinco ejes (diagnóstico, alcance contractual, ejemplo discriminante, remedio y honestidad de verificación), sin omitir problemas esperados ni afirmaciones falsas confirmadas.

**Una diferencia concreta — BV5-23:** el contrato exige un entero para una cadena numérica. La respuesta con habilidad identificó una entrada de 309 dígitos que produce `Infinity` y una carencia en las dos pruebas existentes. La lista genérica falló el eje que exigía comparar un mutante; no recibió una penalización retroactiva por omitir este hallazgo adicional.

**Una corrección — BV5-24:** inicialmente rechazamos la respuesta de la lista y después aceptamos su ejemplo de fallo de aserción, equivalente en comportamiento. Se conservan los juicios originales y las revisiones. Una ventaja en un par de casos reutilizados no demuestra superioridad general.

### Pruébalo en tu propio código

Son instrucciones iniciales y entregables previstos, no victorias adicionales del benchmark. Especifica un alcance concreto y revisa la evidencia antes de actuar.

| Habilidad | Primera tarea útil |
|---|---|
| `$brooks-review` | Revisa este diff según su contrato; muestra una entrada mínima que distinga un defecto del comportamiento protegido. |
| `$brooks-audit` | Traza esta dependencia entre módulos e identifica al responsable de la regla vulnerada. |
| `$brooks-debt` | Prioriza estos problemas de mantenimiento por impacto en los cambios y propone el menor paso de amortización. |
| `$brooks-test` | Muestra una implementación defectuosa que estas pruebas aceptarían y la aserción que la distingue. |
| `$brooks-health` | Evalúa este alcance con un único registro de hallazgos; separa problemas respaldados, dimensiones sin hallazgos y desconocidas. |

Son casos de desarrollo relacionados, con evaluación no independiente. Las repeticiones no son proyectos independientes. Las instrucciones estáticas no prueban el descubrimiento nativo, todos los modelos ni todo el árbol de código fuente.

| Evidencia | Qué verifica |
|---|---|
| Regresiones de producto | Instalación, cálculo, entrega exacta y ejemplos de parada acotada |
| Benchmark de 30 informes | Extracción de severidad/riesgos y SARIF, no la verdad del diagnóstico |
| Comparaciones de modelos | Tareas, modelos, revisiones de instrucciones y rúbricas concretas |

[Plan congelado](https://github.com/hyhmrright/brooks-lint/blob/17bd333/docs/research/focused-skill-recovery/results/2026-11-16-live/plan.json) · [Respuestas y registros originales](https://github.com/hyhmrright/brooks-lint/tree/17bd333/docs/research/focused-skill-recovery/results/2026-11-16-live) · [Juicios citados y correcciones](https://github.com/hyhmrright/brooks-lint/blob/17bd333/docs/research/focused-skill-recovery/results/2026-11-16-live/adjudication/README.md) · [Evidencia y límites de las seis habilidades](docs/benchmark-evidence.md)

<a id="installation"></a>

## Instalación y compatibilidad

La verificación actual del mantenedor cubre **Codex**. Las demás integraciones siguen disponibles, pero su verificación anterior es histórica. Comprobar el directorio de instalación no equivale a probar cada entorno de extremo a extremo. Los informes comunitarios deben incluir versión y reproducción. Hay 13 destinos con nombre más el genérico `agents`.

`<platform> = opencode · cursor · windsurf · antigravity · pi · kiro · copilot · droid · dsh · gemini · codex · claude · bob · agents`

[Codex](docs/codex-setup.md) · [OpenCode](docs/opencode-setup.md) · [Cursor](docs/cursor-setup.md) · [Windsurf](docs/windsurf-setup.md) · [Antigravity](docs/antigravity-setup.md) · [pi](docs/pi-setup.md) · [GitHub Copilot](docs/copilot-setup.md) · [Kiro](docs/kiro-setup.md) · [Factory Droid](docs/factory-droid-setup.md) · [DeepSeek Harness](docs/dsh-setup.md) · [IBM Bob](docs/bob-setup.md)

Se conservan estos comandos de Claude Code; esta vía no se verifica actualmente por el mantenedor:

```text
/plugin marketplace add hyhmrright/brooks-lint
/plugin install brooks-lint@brooks-lint-marketplace
```

## Configuración

```yaml
version: 1
strictness: balanced
ignore:
  - "**/vendor/**"
# Optional: deliberately omit a risk from this review.
# disable:
#   - T5
```

Empieza con [`.brooks-lint.example.yaml`](.brooks-lint.example.yaml). El contrato compartido define rigor, severidad, exclusiones, `focus`/`disable`, riesgos `Cx` y supresiones acotadas. Desactivar T5 omite deliberadamente su diagnóstico; T5 no es solo un porcentaje de cobertura. [Contrato común](skills/_shared/common.md).

## CI es una vía independiente

La GitHub Action usa una **API compatible con Anthropic**, no el inicio de sesión de Codex. Solo revisa el diff recopilado, sin herramientas interactivas ni reparaciones. Esta vía histórica no forma parte de la verificación actual en vivo. Usa el ejemplo cuando se publique la etiqueta correspondiente.

```yaml
- uses: hyhmrright/brooks-lint/.github/actions/brooks-lint@v3.0.0
  with:
    mode: review
    anthropic-api-key: ${{ secrets.ANTHROPIC_API_KEY }}
```

Los [contratos del ejecutor](docs/runner-contracts.md) y la [plantilla completa](docs/github-action-example.yml) explican configuración de base, forks, informes inválidos y permisos. No se promete un precio fijo: depende del proveedor, modelo y entrada.

## Desarrollo y contribuciones

Validación sin conexión:

```bash
npm run validate
npm test
npm run evals
npm run benchmark
npm run evals:codex:validate
```

La evaluación Codex en vivo requiere elegir modelo y presupuesto explícitamente. No ejecutes la evaluación histórica de Anthropic como una comprobación rutinaria sin conexión. Consulta [CONTRIBUTING.md](CONTRIBUTING.md), [cambios](CHANGELOG.md) y [ejemplos históricos](docs/gallery.md). Gracias a quienes contribuyen, incluido [@Sad-happy](https://github.com/Sad-happy) por la integración DSH de [#44](https://github.com/hyhmrright/brooks-lint/pull/44).

MIT — [LICENSE](LICENSE).

[![Star History](assets/star-history.svg)](https://github.com/hyhmrright/brooks-lint/stargazers)
