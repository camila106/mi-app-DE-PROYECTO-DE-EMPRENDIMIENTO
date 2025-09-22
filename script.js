const materialesPorTipo = {
  laptop: { pesoBase: 2, metal_frac: 0.25, plast_frac: 0.45, vidrio_frac: 0.05 },
  desktop: { pesoBase: 7, metal_frac: 0.35, plast_frac: 0.35, vidrio_frac: 0.05 },
  celular: { pesoBase: 0.18, metal_frac: 0.20, plast_frac: 0.30, vidrio_frac: 0.30 },
  tablet: { pesoBase: 0.5, metal_frac: 0.20, plast_frac: 0.40, vidrio_frac: 0.20 }
};

let dispositivos = [];
let graficaCO2, graficaDispositivos;

// ================== CALCULAR IMPACTO ==================
function calcularImpacto() {
  const tipo = document.getElementById("tipo").value;
  const estado = document.getElementById("estado").value;
  let peso = parseFloat(document.getElementById("peso").value);
  const bateria = document.getElementById("bateria").value === "si";

  if (isNaN(peso) || peso <= 0) peso = materialesPorTipo[tipo].pesoBase;

  const fracs = materialesPorTipo[tipo];
  const metal = peso * fracs.metal_frac;
  const plastico = peso * fracs.plast_frac;
  const vidrio = peso * fracs.vidrio_frac;
  const ahorroCO2 = (metal + plastico + vidrio) * 2;

  const recomendacion =
    estado === "funciona" ? "✅ Donación o reutilización" :
    estado === "reparacion" ? "🛠️ Reparación recomendada" :
    "♻️ Desmontaje para repuestos y reciclaje";

  const resultado = document.getElementById("resultado");
  resultado.innerHTML = `
    <h3>📊 Impacto estimado</h3>
    <p><strong>Peso:</strong> ${peso.toFixed(2)} kg</p>
    <p><strong>Ahorro CO₂:</strong> ${ahorroCO2.toFixed(2)} kg</p>
    <p><em>${recomendacion}</em></p>
    <button id="registrarBtn">📋 Registrar dispositivo</button>
  `;
  resultado.classList.add("show");

  document.getElementById("registrarBtn").addEventListener("click", () => {
    const id = Date.now();
    dispositivos.push({ id, tipo, estado, peso, bateria, co2Ahorrado: ahorroCO2 });
    actualizarLista();
    alert("✅ Dispositivo registrado correctamente");
  });
}

// ================== LISTA ==================
function actualizarLista() {
  const lista = document.getElementById("lista");
  lista.innerHTML = "";

  dispositivos.forEach((d, index) => {
    const li = document.createElement("li");
    li.innerHTML = `
      ${index + 1}. ${d.tipo.toUpperCase()} — 
      ${d.peso.toFixed(2)} kg — 
      CO₂: ${d.co2Ahorrado.toFixed(2)} kg 
      <button onclick="generarPDF(${d.id})">📄 PDF</button>
    `;
    lista.appendChild(li);
  });

  actualizarDashboard();
}

// ================== PDF + QR ==================
function generarPDF(id) {
  const d = dispositivos.find(x => x.id === id);
  if (!d) return;

  const datosQR = `MTC ♻️
Tipo: ${d.tipo}
Peso: ${d.peso.toFixed(2)} kg
Estado: ${d.estado}
CO₂ Ahorrado: ${d.co2Ahorrado.toFixed(2)} kg`;

  const qr = new QRious({
    element: document.getElementById("qrCanvas"),
    value: datosQR,
    size: 150
  });

  const imgData = document.getElementById("qrCanvas").toDataURL("image/png");
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF();

  // Marco
  pdf.setDrawColor(0, 200, 83);
  pdf.setLineWidth(2);
  pdf.rect(5, 5, 200, 287);

  // Logo / título
  pdf.setFontSize(22);
  pdf.setTextColor(0, 150, 136);
  pdf.text("♻️ MTC", 105, 20, { align: "center" });

  pdf.setFontSize(14);
  pdf.setTextColor(0, 0, 0);
  pdf.text("Etiqueta de Reciclaje Electrónico", 105, 30, { align: "center" });

  // Datos
  pdf.setFontSize(12);
  pdf.text(`📦 Tipo: ${d.tipo}`, 20, 50);
  pdf.text(`⚖️ Peso: ${d.peso.toFixed(2)} kg`, 20, 60);
  pdf.text(`⚙️ Estado: ${d.estado}`, 20, 70);
  pdf.text(`🌍 Ahorro CO₂: ${d.co2Ahorrado.toFixed(2)} kg`, 20, 80);
  pdf.text(d.bateria ? "🔋 Incluye batería (manejo especial)" : "🚫 Sin batería", 20, 90);

  // QR
  pdf.addImage(imgData, "PNG", 130, 50, 60, 60);

  // Footer
  pdf.setFontSize(10);
  pdf.setTextColor(100);
  pdf.text("🌱 Proyecto escolar – MTC", 105, 280, { align: "center" });

  pdf.save(`Etiqueta_${d.tipo}_${id}.pdf`);
}

// ================== DASHBOARD ==================
function actualizarDashboard() {
  const co2PorTipo = {};
  const conteoTipos = {};

  dispositivos.forEach(d => {
    co2PorTipo[d.tipo] = (co2PorTipo[d.tipo] || 0) + d.co2Ahorrado;
    conteoTipos[d.tipo] = (conteoTipos[d.tipo] || 0) + 1;
  });

  const etiquetas = Object.keys(co2PorTipo);
  const datosCO2 = Object.values(co2PorTipo);
  const datosConteo = Object.values(conteoTipos);

  // CO₂
  if (graficaCO2) graficaCO2.destroy();
  graficaCO2 = new Chart(document.getElementById("graficaCO2"), {
    type: "bar",
    data: {
      labels: etiquetas,
      datasets: [{
        label: "CO₂ ahorrado (kg)",
        data: datosCO2,
        backgroundColor: ["#4CAF50", "#2196F3", "#FFC107", "#E91E63"]
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false },
        title: { display: true, text: "🌍 CO₂ evitado por tipo de dispositivo" }
      }
    }
  });

  // Dispositivos
  if (graficaDispositivos) graficaDispositivos.destroy();
  graficaDispositivos = new Chart(document.getElementById("graficaDispositivos"), {
    type: "pie",
    data: {
      labels: Object.keys(conteoTipos),
      datasets: [{
        label: "Cantidad de dispositivos",
        data: datosConteo,
        backgroundColor: ["#8BC34A", "#03A9F4", "#FF9800", "#9C27B0"]
      }]
    },
    options: {
      responsive: true,
      plugins: {
        title: { display: true, text: "📦 Distribución de dispositivos" }
      }
    }
  });
}

// ================== EVENTOS ==================
document.getElementById("calcularBtn").addEventListener("click", calcularImpacto);