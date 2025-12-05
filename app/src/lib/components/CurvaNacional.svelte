<script>
  import { onMount } from "svelte";
  import { getCurvaNacional } from "../api.js"; // Asegúrate de haber cambiado el puerto a 3033 en este archivo

  let datos = [];
  let loading = true;
  let error = null;

  // Filtros
  let sexo = "total";
  let tipoRenta = "individual";

  // Variables para la interacción (tooltip)
  let hoverPoint = null;
  let mouseX = 0;
  let mouseY = 0;

  async function cargar() {
    loading = true;
    error = null;
    hoverPoint = null;
    try {
      datos = await getCurvaNacional(sexo, tipoRenta);
    } catch (e) {
      console.error(e);
      error = e.message || "Error cargando curva nacional";
    } finally {
      loading = false;
    }
  }

  onMount(cargar);

  // Constantes de diseño
  const MARGIN = { top: 10, right: 10, bottom: 20, left: 15 };
  const VIEWBOX_WIDTH = 100;
  const VIEWBOX_HEIGHT = 100;
  const INNER_WIDTH = VIEWBOX_WIDTH - MARGIN.left - MARGIN.right;
  const INNER_HEIGHT = VIEWBOX_HEIGHT - MARGIN.top - MARGIN.bottom;

  // Escalas
  const xCoord = (val) => MARGIN.left + (val / 100) * INNER_WIDTH;
  const yCoord = (val) => MARGIN.top + (1 - val / 100) * INNER_HEIGHT;

  // Procesar datos para la línea
  $: curvaSuavizada = (() => {
    if (!datos.length) return [];
    const grupos = {};
    datos.forEach((d) => {
      if (!grupos[d.centil_padres]) grupos[d.centil_padres] = [];
      grupos[d.centil_padres].push(d.centil_hijo);
    });
    const resultado = [];
    for (const centil in grupos) {
      const arr = grupos[centil];
      const media = arr.reduce((a, b) => a + b, 0) / arr.length;
      resultado.push({ centil_padres: Number(centil), centil_hijo: media });
    }
    return resultado.sort((a, b) => a.centil_padres - b.centil_padres);
  })();

  $: puntosSVG = curvaSuavizada
    .map((d) => `${xCoord(d.centil_padres)},${yCoord(d.centil_hijo)}`)
    .join(" ");

  // Manejo del ratón para el Tooltip
  function handleMouseMove(e) {
    if (!curvaSuavizada.length) return;
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    
    // Calcular posición X relativa al viewBox (0-100)
    const clientX = e.clientX - rect.left;
    const scaleX = VIEWBOX_WIDTH / rect.width;
    const svgX = clientX * scaleX;

    // Convertir coordenada SVG a valor de datos (0-100)
    const dataX = ((svgX - MARGIN.left) / INNER_WIDTH) * 100;

    // Buscar el punto más cercano en los datos
    const closest = curvaSuavizada.reduce((prev, curr) => {
      return Math.abs(curr.centil_padres - dataX) < Math.abs(prev.centil_padres - dataX)
        ? curr
        : prev;
    });

    hoverPoint = closest;
    mouseX = e.clientX; // Coordenadas globales para el div del tooltip
    mouseY = e.clientY;
  }

  function handleMouseLeave() {
    hoverPoint = null;
  }
</script>

<div class="chart-container">
  <div class="controls">
    <div class="control-group">
      <label>Sexo</label>
      <select bind:value={sexo} on:change={cargar}>
        <option value="total">Total</option>
        <option value="Hombres">Hombres</option>
        <option value="Mujeres">Mujeres</option>
      </select>
    </div>

    <div class="control-group">
      <label>Tipo de Renta</label>
      <select bind:value={tipoRenta} on:change={cargar}>
        <option value="individual">Individual</option>
        <option value="Hogar">Hogar</option>
      </select>
    </div>

    <button class="btn-refresh" on:click={cargar} disabled={loading}>
      {loading ? 'Cargando...' : '🔄 Actualizar'}
    </button>
  </div>

  {#if error}
    <div class="error-msg">{error}</div>
  {/if}

  <div class="svg-wrapper" on:mousemove={handleMouseMove} on:mouseleave={handleMouseLeave} role="application">
    <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">
      {#each [0, 20, 40, 60, 80, 100] as t}
        <line x1={MARGIN.left} y1={yCoord(t)} x2={100 - MARGIN.right} y2={yCoord(t)} stroke="#e5e7eb" stroke-width="0.3" />
        <text x={MARGIN.left - 2} y={yCoord(t) + 1} class="axis-label" text-anchor="end">{t}</text>
      {/each}

      {#each [0, 20, 40, 60, 80, 100] as t}
        <line x1={xCoord(t)} y1={MARGIN.top} x2={xCoord(t)} y2={100 - MARGIN.bottom} stroke="#e5e7eb" stroke-width="0.3" />
        <text x={xCoord(t)} y={100 - MARGIN.bottom + 4} class="axis-label" text-anchor="middle">{t}</text>
      {/each}

      <line x1={MARGIN.left} y1={100 - MARGIN.bottom} x2={100 - MARGIN.right} y2={100 - MARGIN.bottom} stroke="#9ca3af" stroke-width="0.5" />
      <line x1={MARGIN.left} y1={MARGIN.top} x2={MARGIN.left} y2={100 - MARGIN.bottom} stroke="#9ca3af" stroke-width="0.5" />

      <line x1={xCoord(0)} y1={yCoord(0)} x2={xCoord(100)} y2={yCoord(100)} stroke="#d1d5db" stroke-width="0.4" stroke-dasharray="3 1" />

      <text x="55" y="98" class="axis-title" text-anchor="middle">Riqueza de los Padres (Centil)</text>
      <text x="-45" y="4" class="axis-title" text-anchor="middle" transform="rotate(-90)">Riqueza de los Hijos (Centil)</text>

      {#if puntosSVG}
        <polyline fill="none" stroke="#2563eb" stroke-width="1.2" points={puntosSVG} stroke-linecap="round" stroke-linejoin="round" />
        
        <polyline fill="#3b82f6" fill-opacity="0.1" points={`${xCoord(0)},${yCoord(0)} ${puntosSVG} ${xCoord(100)},${yCoord(0)}`} />
      {/if}

      {#if hoverPoint}
        <circle 
          cx={xCoord(hoverPoint.centil_padres)} 
          cy={yCoord(hoverPoint.centil_hijo)} 
          r="1.5" 
          fill="white" 
          stroke="#2563eb" 
          stroke-width="0.8" 
        />
        <line x1={xCoord(hoverPoint.centil_padres)} y1={yCoord(hoverPoint.centil_hijo)} x2={xCoord(hoverPoint.centil_padres)} y2={100 - MARGIN.bottom} stroke="#2563eb" stroke-width="0.2" stroke-dasharray="1 1" />
        <line x1={MARGIN.left} y1={yCoord(hoverPoint.centil_hijo)} x2={xCoord(hoverPoint.centil_padres)} y2={yCoord(hoverPoint.centil_hijo)} stroke="#2563eb" stroke-width="0.2" stroke-dasharray="1 1" />
      {/if}
    </svg>
  </div>

  {#if hoverPoint}
    <div class="tooltip" style="top: {mouseY - 50}px; left: {mouseX + 15}px;">
      <strong>Padres: {hoverPoint.centil_padres}%</strong><br/>
      Hijos: {hoverPoint.centil_hijo.toFixed(1)}%
    </div>
  {/if}
</div>

<style>
  .chart-container {
    font-family: 'Inter', sans-serif;
  }

  .controls {
    display: flex;
    gap: 20px;
    margin-bottom: 20px;
    padding-bottom: 20px;
    border-bottom: 1px solid #eee;
    align-items: flex-end;
  }

  .control-group {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  label {
    font-size: 0.85rem;
    font-weight: 600;
    color: #4b5563;
  }

  select {
    padding: 8px 12px;
    border-radius: 6px;
    border: 1px solid #d1d5db;
    background-color: white;
    font-size: 0.9rem;
    color: #374151;
    outline: none;
    cursor: pointer;
  }

  select:hover {
    border-color: #9ca3af;
  }

  .btn-refresh {
    padding: 8px 16px;
    background-color: #2563eb;
    color: white;
    border: none;
    border-radius: 6px;
    font-weight: 500;
    cursor: pointer;
    transition: background 0.2s;
  }

  .btn-refresh:hover {
    background-color: #1d4ed8;
  }

  .btn-refresh:disabled {
    background-color: #93c5fd;
    cursor: not-allowed;
  }

  .svg-wrapper {
    width: 100%;
    max-width: 800px;
    margin: 0 auto;
    position: relative;
    cursor: crosshair;
  }

  .axis-label {
    font-size: 3px;
    fill: #6b7280;
  }

  .axis-title {
    font-size: 3.5px;
    fill: #111827;
    font-weight: 600;
  }

  .error-msg {
    color: #ef4444;
    background: #fef2f2;
    padding: 10px;
    border-radius: 6px;
    margin-bottom: 10px;
  }

  .tooltip {
    position: fixed;
    background: rgba(17, 24, 39, 0.9);
    color: white;
    padding: 8px 12px;
    border-radius: 6px;
    font-size: 0.85rem;
    pointer-events: none;
    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
    z-index: 100;
  }
</style>