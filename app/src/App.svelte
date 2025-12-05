<script>
  import CurvaNacional from "./lib/components/CurvaNacional.svelte";
  import RankingCCAA from "./lib/components/RankingCCAA.svelte";
</script>

<main>
  <header>
    <h1>🚀 Dashboard — Ascensor Social</h1>
    <p>Análisis de movilidad intergeneracional en España</p>
  </header>

  <div class="container">
    <section class="card">
      <CurvaNacional />
    </section>
    
    <section class="card">
      <RankingCCAA />
    </section>
  </div>
</main>

<style>
  :global(body) {
    margin: 0;
    font-family: 'Inter', system-ui, -apple-system, sans-serif;
    background-color: #f3f4f6;
    color: #1f2937;
  }

  main {
    max-width: 1200px;
    margin: 0 auto;
    padding: 40px 20px;
  }

  header {
    text-align: center;
    margin-bottom: 40px;
  }

  h1 {
    font-size: 2.5rem;
    font-weight: 800;
    margin-bottom: 10px;
    color: #111827;
  }

  p {
    font-size: 1.1rem;
    color: #6b7280;
  }

  .container {
    display: flex;
    flex-direction: column;
    gap: 30px;
  }

  .card {
    background: white;
    padding: 30px;
    border-radius: 16px;
    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
    border: 1px solid #e5e7eb;
  }
</style>