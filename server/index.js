// server/index.js
import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import csv from "csv-parser";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3033;

app.use(cors());
app.use(express.json());

// 🟢 CORRECCIÓN 1: La ruta DATA_DIR debe apuntar directamente a 'data' dentro de 'server'
// __dirname es /server. El path debe ser /server/data.
const DATA_DIR = path.join(__dirname, "data");


// --- util para leer CSV con caché en memoria ---

const cache = {};

/**
 * Función genérica para cargar un CSV y parsearlo.
 * @param {string} fileName - Nombre del archivo CSV.
 * @param {object} options - Opciones de parseo (separator, encoding).
 * @returns {Promise<object[]>} Array de objetos representando las filas del CSV.
 */
function loadCsv(fileName, options = {}) {
  const { separator = ",", encoding = "utf-8" } = options;

  return new Promise((resolve, reject) => {
    const results = [];
    const filePath = path.join(DATA_DIR, fileName); 

    fs.createReadStream(filePath, { encoding })
      .pipe(csv({ separator }))
      .on("data", (row) => results.push(row))
      .on("end", () => resolve(results))
      .on("error", (err) => reject(err));
  });
}

/**
 * Obtiene un dataset del caché o lo carga si no existe.
 * @param {string} key - Clave de caché.
 * @param {string} fileName - Nombre del archivo CSV a cargar.
 * @returns {Promise<object[]>} Dataset.
 */
async function getDataset(key, fileName) {
  if (!cache[key]) {
    console.log(`📥 Cargando ${fileName}...`);
    cache[key] = await loadCsv(fileName); 
    console.log(`✅ ${fileName} cargado (${cache[key].length} filas)`);
  }
  return cache[key];
}

// ---------------------------------------------------
// -------------------- ENDPOINTS --------------------
// ---------------------------------------------------


// ---------- 1) Curva de movilidad nacional ----------
// GET /api/nacional/curva
// 🟢 CORRECCIÓN 2: Nombre de archivo actualizado a 'curva_movilidad_nacional.csv'
app.get("/api/nacional/curva", async (req, res) => {
  try {
    const datos = await getDataset("curva_nacional", "curva_movilidad_nacional.csv");
    
    const salida = datos
      .map((d) => {
        const centil_padres = Number(d.centil_padres);
        const centil_hijo = Number(d.centil_hijo_loess); 

        return {
          centil_padres,
          centil_hijo: isNaN(centil_hijo) ? null : centil_hijo,
          sexo: d.sexo || "total",
          tipo_renta: d.tipo_renta || "individual",
        };
      })
      .sort((a, b) => a.centil_padres - b.centil_padres);

    res.json(salida);
  } catch (err) {
    console.error("Error en /api/nacional/curva:", err);
    res.status(500).json({ error: "Error cargando curva nacional" });
  }
});


// ---------- 2) Ranking por CCAA (padres centil 20) ----------
// GET /api/ccaa/ranking
// Nombre de archivo: "ranking_ccaa_centil_padres_20.csv" (OK)
app.get("/api/ccaa/ranking", async (req, res) => {
  try {
    const datos = await getDataset(
      "ranking_ccaa_p20",
      "ranking_ccaa_centil_padres_20.csv"
    );

    const salida = datos
      .map((d) => ({
        nombre_ccaa: d.ccaa, 
        centil_padres_base: 20, 
        centil_hijo_medio: Number(d.centil_hijo_loess) 
      }))
      .sort((a, b) => b.centil_hijo_medio - a.centil_hijo_medio);

    res.json(salida);
  } catch (err) {
    console.error("Error en /api/ccaa/ranking:", err);
    res.status(500).json({ error: "Error cargando ranking CCAA" });
  }
});

// ---------- 3) Distribución de quintiles nacional ----------
// GET /api/quintiles/nacional
// 🟢 CORRECCIÓN 3: Nombre de archivo actualizado a 'distribucion_quintiles_nacional.csv'
app.get("/api/quintiles/nacional", async (req, res) => {
  try {
    const datos = await getDataset(
      "quintiles_nacional",
      "distribucion_quintiles_nacional.csv"
    );
    
    // Asumimos que las columnas en el CSV son 'quintil_padres', '1', '2', '3', '4', '5'
    const salida = datos.map((d) => ({
      quintil_padres: Number(d.quintil_padres),
      q_hijo_1: Number(d["1"]),
      q_hijo_2: Number(d["2"]),
      q_hijo_3: Number(d["3"]),
      q_hijo_4: Number(d["4"]),
      q_hijo_5: Number(d["5"])
    }));

    res.json(salida);
  } catch (err) {
    console.error("Error en /api/quintiles/nacional:", err);
    res.status(500).json({ error: "Error cargando quintiles nacionales" });
  }
});

// ---------- 4) Conversor centil → euros (hijos) ----------
// GET /api/conversor/hijos
// 🟢 CORRECCIÓN 4: Nombre de archivo actualizado a 'conversor_centiles_a_euros_hijos.csv'
app.get("/api/conversor/hijos", async (req, res) => {
  try {
    const datos = await getDataset(
      "conv_hijos",
      "conversor_centiles_a_euros_hijos.csv"
    );

    const salida = datos.map((d) => ({
      percentil: Number(d.percentil), 
      euros: Number(d.euros) 
    }));

    res.json(salida);
  } catch (err) {
    console.error("Error en /api/conversor/hijos:", err);
    res.status(500).json({ error: "Error cargando conversor hijos" });
  }
});

// ---------- 5) Conversor centil → euros (padres) ----------
// GET /api/conversor/padres
// 🟢 CORRECCIÓN 5: Nombre de archivo actualizado a 'conversor_centiles_a_euros_padres.csv'
app.get("/api/conversor/padres", async (req, res) => {
  try {
    const datos = await getDataset(
      "conv_padres",
      "conversor_centiles_a_euros_padres.csv"
    );

    const salida = datos.map((d) => ({
      percentil: Number(d.percentil), 
      euros: Number(d.euros) 
    }));

    res.json(salida);
  } catch (err) {
    console.error("Error en /api/conversor/padres:", err);
    res.status(500).json({ error: "Error cargando conversor padres" });
  }
});


// ---------- Arrancar servidor ----------

app.listen(PORT, () => {
  console.log(`🚀 API ascensor social escuchando en http://localhost:${PORT}`);
});