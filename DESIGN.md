# Sistema visual de Nexus Life

Documento vivo: si cambias un token o una regla, actualízalo aquí en el mismo commit.

## Principios

1. **Accesibilidad primero.** Si no cumple contraste o no se puede usar con teclado, no está terminado.
2. **Un solo acento para la UI.** El azul de marca manda en botones, enlaces y foco. Los colores `accent-*` son solo decoración de escenas.
3. **Jerarquía con tipografía, no con muchos tamaños.** Cuatro niveles (`display`, `heading`, `body`, `label`) bastan.
4. **Tokens semánticos, nunca hex sueltos.** `ink`, `muted`, `surface*`, `card`, `border` funcionan en claro y oscuro.
5. **Movimiento es opcional.** Todo lo decorativo respeta `prefers-reduced-motion`.

## Color y contraste

Fuentes: `src/app/globals.css` (tokens RGB) y `tailwind.config.ts` (nombres de Tailwind). Ratios calculados por `src/lib/contrast.test.ts`:

| Par | Claro | Oscuro | Mínimo WCAG |
|---|---|---|---|
| `ink` sobre `surface` | 15.03:1 | 16.07:1 | 4.5:1 |
| `muted` sobre `card` | 5.32:1 | 6.44:1 | 4.5:1 |
| `muted` sobre `surface-strong` | 4.58:1 | 5.59:1 | 4.5:1 |
| blanco sobre `brand-600` | 6.70:1 | 5.15:1 | 4.5:1 |
| `brand-700` sobre `card` | 8.72:1 | 8.44:1 | 4.5:1 |

`--ring` es el color del `:focus-visible` (azul marca en claro, azul claro en oscuro).

## Tipografía

`Plus Jakarta Sans`. Escala en `tailwind.config.ts`, con `clamp()` para que no se rompa en es/en ni en móvil:

- `text-display` — H1 del hero.
- `text-heading` — H2 de sección y H3 de funciones.
- `text-body` — párrafos y listas.
- `text-label` — badges, botones y metadatos.

## Superficies, radios y objetivos

- `rounded-full` solo para pills (badges y navegación).
- `rounded-control` (14 px) para botones e inputs.
- `rounded-panel` (24 px) para tarjetas grandes.
- `rounded-4xl` (32 px) para escenas y contenedores destacados.
- Todo control interactivo: **mínimo 44 px** de alto (`min-h-11`), CTAs principales `min-h-12`.

## Reglas de uso

```ts
import { buttonStyles } from "@/components/ui/button";

<a className={`mt-8 ${buttonStyles("primary", "lg")}`}>…</a>
<button className={buttonStyles("ghost")}>…</button>
```

- Usa `buttonStyles` en vez de escribir `bg-brand-600 px-4 py-2 ...` a mano.
- El hover de `primary` es `brightness`, no `brand-700`: en oscuro `brand-700` es claro y con texto blanco no se lee.
- Los enlaces externos pasan por `linkAttrs()` de `src/lib/contact.ts`.
- Los textos viven en `src/messages/*.json` con las mismas claves en es/en.
- El precio vive en `src/config/pricing.ts`; nada de cifras en los mensajes.

## Verificación

- `npm test` incluye el test de contraste (AA en ambos temas) y la paridad es/en.
- `npm run check:contrast` ejecuta solo ese test.
- Con el skill `browser`: revisar `/es` y `/en`, claro y oscuro, a 1440 px y 375 px; `console` sin errores; `lighthouse` para accesibilidad/SEO.
- No ejecutar `next build` mientras `next dev` esté corriendo: ambos comparten `.next` y se corrompe el manifest.

## Referencias

- [Material Design 3 — accesibilidad y contraste](https://m3.material.io/foundations/designing/color-contrast)
- [Material Design 3 — tipografía](https://m3.material.io/styles/typography/applying-type)
- [Meta — accesibilidad mediante design systems](https://www.meta.com/design-at-meta/blog/accessibility-and-design-systems/)
- [NVIDIA Elements — tipografía y tokens](https://nvidia.github.io/elements/docs/foundations/typography/)
