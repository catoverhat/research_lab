---
name: "Research Lab — Cuaderno de Laboratorio"
description: "Sistema visual sobrio, preciso y de alto contraste para investigar, registrar experimentos y decidir con evidencia."
---

## Overview

**Research Lab** adopta la estética de un **cuaderno de laboratorio moderno e informe científico**. La interfaz prioriza la legibilidad de datos densos, la alineación tabular de cifras y la honestidad epistémica: lo desconocido se muestra como «—», los totales incompletos se advierten explícitamente y ningún estado depende solo del color.

El diseño es **modo claro primero** (inspirado en papel técnico limpio y tinta oscura), con soporte completo para **modo oscuro** en entornos de poca luz y una hoja de estilos pensada para **impresión y PDF en blanco y negro**. No utiliza degradados decorativos, ilustraciones ni fotografías de stock.

## Colors

La estructura visual descansa sobre neutros fríos de papel técnico y pizarra. Un único color de acento (`primary`, azul cobalto de laboratorio) guía las acciones principales; los colores semánticos (`success`, `warning`, `error`) se reservan exclusivamente para estados, diferencias validadas y avisos del sistema.

Para las gráficas se define una paleta de cuatro series distinguible con daltonismo (basada en Okabe-Ito). Los textos de ejes, leyendas y etiquetas usan siempre `on-surface` u `on-surface-variant`, nunca el color de la serie. En impresión B/N las series se distinguen además por patrón de trazo o marcador.

```yaml
colors:
  series-1: "#0072B2"
  series-2: "#D55E00"
  series-3: "#009E73"
  series-4: "#CC79A7"
  light:
    primary: "#00288E"
    on-primary: "#FFFFFF"
    primary-container: "#1E40AF"
    on-primary-container: "#A8B8FF"
    secondary: "#525C87"
    on-secondary: "#FFFFFF"
    secondary-container: "#C3CCFE"
    on-secondary-container: "#4C5680"
    tertiary: "#611E00"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#872D00"
    on-tertiary-container: "#FFA583"
    error: "#B91C1C"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000B"
    success: "#006D30"
    on-success: "#FFFFFF"
    success-container: "#95F8A7"
    on-success-container: "#00210A"
    warning: "#9B4500"
    on-warning: "#FFFFFF"
    warning-container: "#FFDBCA"
    on-warning-container: "#331200"
    background: "#F8F9FF"
    on-background: "#0B1C30"
    surface: "#F8F9FF"
    surface-dim: "#CBDBF5"
    surface-bright: "#F8F9FF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#EFF4FF"
    surface-container: "#E5EEFF"
    surface-container-high: "#DCE9FF"
    surface-container-highest: "#D3E4FE"
    on-surface: "#0B1C30"
    surface-variant: "#E1E1F2"
    on-surface-variant: "#444653"
    outline: "#757684"
    outline-variant: "#C4C5D5"
    inverse-surface: "#213145"
    inverse-on-surface: "#EAF1FF"
    inverse-primary: "#B8C4FF"
  dark:
    primary: "#B8C4FF"
    on-primary: "#002584"
    primary-container: "#1E40AF"
    on-primary-container: "#A8B8FF"
    secondary: "#BBC4F6"
    on-secondary: "#242E56"
    secondary-container: "#3B446E"
    on-secondary-container: "#A9B3E3"
    tertiary: "#FFB59A"
    on-tertiary: "#5A1B00"
    tertiary-container: "#872D00"
    on-tertiary-container: "#FFA583"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000B"
    on-error-container: "#FFDAD6"
    success: "#79DB8D"
    on-success: "#003916"
    success-container: "#005323"
    on-success-container: "#95F8A7"
    warning: "#FFB68E"
    on-warning: "#532200"
    warning-container: "#763300"
    on-warning-container: "#FFDBCA"
    background: "#031427"
    on-background: "#D3E4FE"
    surface: "#031427"
    surface-dim: "#031427"
    surface-bright: "#2A3A4F"
    surface-container-lowest: "#000F21"
    surface-container-low: "#0B1C30"
    surface-container: "#102034"
    surface-container-high: "#1B2B3F"
    surface-container-highest: "#26364A"
    on-surface: "#D3E4FE"
    surface-variant: "#444653"
    on-surface-variant: "#C4C5D5"
    outline: "#8E909F"
    outline-variant: "#444653"
    inverse-surface: "#D3E4FE"
    inverse-on-surface: "#213145"
    inverse-primary: "#3755C3"
```

## Typography

Se utiliza una tríada tipográfica técnica y de alta legibilidad: **Archivo** para encabezados y títulos de sección, **Commissioner** para lectura de informes, etiquetas y formularios, y **Spline Sans Mono** para códigos de versión (`P1 v2`), cifras tabulares, fechas y unidades. Toda cifra en tablas, métricas y diferencias debe aplicar `tabular-nums`.

```yaml
typography:
  display-md:
    fontFamily: "Archivo"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-md-mobile:
    fontFamily: "Archivo"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Archivo"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Archivo"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Archivo"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Commissioner"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Commissioner"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.25px
  label-sm:
    fontFamily: "Commissioner"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.4px
  mono-md:
    fontFamily: "Spline Sans Mono"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
    fontFeature: "'tnum' 1"
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
    fontFeature: "'tnum' 1"
```

## Layout & Spacing

En escritorio (`>= 1024px`) la aplicación usa una grilla fluida centrada con ancho máximo de `1200px` y márgenes de página de `24px`. En móvil (`390px`) colapsa a una sola columna con objetivos táctiles mínimos de `44px` de altura para botones, filas seleccionables y controles de formulario. La escala espacial sigue múltiplos estrictos de `4px` y `8px`.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 24px
```

## Elevation & Depth

La jerarquía se construye mediante **capas tonales y bordes finos de bajo contraste** (`outline-variant`), evitando sombras pesadas o efectos de desenfoque (`backdrop-blur`). Los contenedores principales usan `surface-container-lowest` sobre el fondo `surface`, y las filas alternas o bloques de resumen usan `surface-container-low`. En modo impresión todos los fondos se resuelven a blanco con bordes de `1px` en gris neutro.

## Shapes

Geometría sobria y precisa de instrumento técnico: esquinas ligeramente suavizadas (`4px` a `8px`) en tarjetas, tablas y campos de formulario; píldoras (`9999px`) reservadas únicamente para insignias de estado con texto.

```yaml
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 8px
  lg: 12px
  full: 9999px
```

## Motion & Micro-interaction

Las transiciones son secas y rápidas para no distraer durante el análisis o el registro en cocina y tienda. Se respeta siempre `prefers-reduced-motion` y solo se animan `opacity`, `color` y `transform`.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 140ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Idioma y tono:** Español de República Dominicana, directo, técnico y claro. Sin tecnicismos innecesarios ni adjetivos promocionales.
- **Formatos:** Fechas en `dd/mm/aaaa` (ej. `01/12/2026`). Moneda en `RD$` con dos decimales y coma de miles (`RD$1,234.50`). Unidades estándar: `g`, `ml`, `ud`.
- **Reglas de datos visibles:**
  - Lo desconocido se muestra siempre como `—`, nunca como `0`.
  - Un total con precios faltantes se indica en línea: `RD$88.26 · faltan 2 precios`.
  - Las diferencias llevan signo y porcentaje: `+1.5 (+25%)`, `−RD$20.89 (−19%)`.
  - «Mejor» o «peor» se muestran con flecha, palabra y color a la vez (`↑ Mejor`, `↓ Peor`) solo cuando los datos alcanzan; si no alcanzan, la diferencia va neutra en `on-surface-variant`.
  - Todos los estados van en insignias de texto explícito, nunca solo color:
    - Proyecto: `Planificado`, `Activo`, `En pausa`, `Terminado`, `Archivado`.
    - Receta: `Borrador`, `Propuesta`, `Probada`, `Validada`, `Descartada`.
    - Experimento: `Planificado`, `Realizado`, `Fallido`, `Cancelado`.
    - Hipótesis: `Pendiente`, `En prueba`, `Respaldada`, `Refutada`, `Inconclusa`.
    - Evidencia: `Confirmado`, `Preliminar`, `Anecdótico`.
  - **Inmutabilidad:** Lo registrado no se sobrescribe (los precios solo se añaden; una receta probada queda congelada y se crea una nueva versión; un experimento realizado no vuelve a planificado). Esto se explica con un aviso claro y botones activos para la acción válida (ej. «Crear versión v3»), evitando botones deshabilitados confusos.
  - **Zona de peligro:** Eliminar un elemento pide confirmación explícita y se aísla al final de la página.
- **Accesibilidad (WCAG 2.2 AA):** Enlace «Saltar al contenido» al inicio, foco visible de alto contraste, etiquetas siempre visibles sobre cada campo, línea de ayuda debajo cuando hace falta, errores junto al campo y resumen arriba, y objetivos táctiles mínimos de `44px` en móvil.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Alert** → `@components/alert.html` — `alert-info`
- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
