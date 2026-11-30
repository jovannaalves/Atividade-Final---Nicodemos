// Usa o seu link /exec oficial
const URL_API = "https://script.google.com/macros/s/AKfycbyFVYc3tpTOQtDuAp0yh7bR15LZSaikYV0-QXovf31ssdvVne7f5n_G_ktmRQPipRb7Fg/exec";

let chartTemp, chartUmid;
let carregando = false;

function iniciarGraficos() {
  const opcoesComuns = {
    responsive: true,
    animation: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { ticks: { color: '#94a3b8', maxTicksLimit: 10 }, grid: { color: '#334155' } },
      y: { ticks: { color: '#94a3b8' }, grid: { color: '#334155' } }
    }
  };

  chartTemp = new Chart(document.getElementById('graficoTemp'), {
    type: 'line',
    data: {
      labels: [],
      datasets: [{
        label: 'Temperatura (°C)',
        data: [],
        borderColor: '#f97316',
        backgroundColor: '#f97316',
        tension: 0.3,
        pointRadius: 3
      }]
    },
    options: opcoesComuns
  });

  chartUmid = new Chart(document.getElementById('graficoUmid'), {
    type: 'line',
    data: {
      labels: [],
      datasets: [{
        label: 'Umidade (%)',
        data: [],
        borderColor: '#38bdf8',
        backgroundColor: '#38bdf8',
        tension: 0.3,
        pointRadius: 3
      }]
    },
    options: opcoesComuns
  });
}

async function atualizarDados() {
  if (carregando) return;
  carregando = true;

  try {
    const resposta = await fetch(`${URL_API}?acao=ler&t=${Date.now()}`);
    const linhas = await resposta.json();

    // Ignora a linha 0 (cabeçalho)
    // Colunas: [0] Data e Hora | [1] Umidade | [2] LED | [3] Luminosidade | [4] Temperatura
    const dados = linhas.slice(1).map(col => {
      const dataHora = String(col[0] || '');
      const hora = dataHora.includes(' ') ? dataHora.split(' ')[1] : dataHora;
      return {
        dataHora,
        hora,
        umidade: parseFloat(String(col[1]).replace(',', '.')),
        led: String(col[2] || '--'),
        luminosidade: parseInt(col[3], 10),
        temperatura: parseFloat(String(col[4]).replace(',', '.'))
      };
    }).filter(d => !isNaN(d.temperatura) && !isNaN(d.umidade));

    if (dados.length === 0) return;

    const ultimo = dados[dados.length - 1];
    const temps = dados.map(d => d.temperatura);
    const umids = dados.map(d => d.umidade);

    const tempMin = Math.min(...temps).toFixed(1);
    const tempMax = Math.max(...temps).toFixed(1);
    const tempMed = (temps.reduce((a, b) => a + b, 0) / temps.length).toFixed(1);

    const umidMin = Math.min(...umids).toFixed(1);
    const umidMax = Math.max(...umids).toFixed(1);
    const umidMed = (umids.reduce((a, b) => a + b, 0) / umids.length).toFixed(1);

    // Atualiza Cartões
    document.getElementById('tempAtual').textContent = `${ultimo.temperatura.toFixed(1)} °C`;
    document.getElementById('tempMinMax').textContent = `Mín: ${tempMin} °C | Máx: ${tempMax} °C`;

    document.getElementById('umidAtual').textContent = `${ultimo.umidade.toFixed(1)} %`;
    document.getElementById('umidMinMax').textContent = `Mín: ${umidMin} % | Máx: ${umidMax} %`;

    document.getElementById('tempMedia').textContent = `Temp. Média: ${tempMed} °C`;
    document.getElementById('umidMedia').textContent = `Umidade Média: ${umidMed} %`;

    // LED em destaque azul e Luminosidade abaixo
    document.getElementById('ledEstado').textContent = ultimo.led;
    document.getElementById('lumAtual').textContent = `Luminosidade: ${isNaN(ultimo.luminosidade) ? '--' : ultimo.luminosidade} ADC`;

    document.getElementById('totalLeituras').textContent = dados.length;
    document.getElementById('ultimoHorario').textContent = `Última: ${ultimo.hora}`;

    // Alertas
    const elAlertaTemp = document.getElementById('alertaTemp');
    if (ultimo.temperatura > 30) {
      elAlertaTemp.textContent = 'ALERTA: TEMPERATURA ALTA';
      elAlertaTemp.className = 'alerta perigo';
    } else if (ultimo.temperatura < 18) {
      elAlertaTemp.textContent = 'ALERTA: TEMPERATURA BAIXA';
      elAlertaTemp.className = 'alerta perigo';
    } else {
      elAlertaTemp.textContent = 'TEMPERATURA NORMAL';
      elAlertaTemp.className = 'alerta normal';
    }

    const elAlertaUmid = document.getElementById('alertaUmid');
    if (ultimo.umidade > 70) {
      elAlertaUmid.textContent = 'ALERTA: UMIDADE ALTA';
      elAlertaUmid.className = 'alerta perigo';
    } else if (ultimo.umidade < 40) {
      elAlertaUmid.textContent = 'ALERTA: UMIDADE BAIXA';
      elAlertaUmid.className = 'alerta perigo';
    } else {
      elAlertaUmid.textContent = 'UMIDADE NORMAL';
      elAlertaUmid.className = 'alerta normal';
    }

    // Gráficos
    const recentes = dados.slice(-30);
    chartTemp.data.labels = recentes.map(d => d.hora);
    chartTemp.data.datasets[0].data = recentes.map(d => d.temperatura);
    chartTemp.update();

    chartUmid.data.labels = recentes.map(d => d.hora);
    chartUmid.data.datasets[0].data = recentes.map(d => d.umidade);
    chartUmid.update();

    document.getElementById('statusDot').classList.remove('erro');
    document.getElementById('ultimaAtualizacao').textContent = `Sincronizado às ${new Date().toLocaleTimeString('pt-BR')}`;
  } catch (erro) {
    console.error('Erro na leitura:', erro);
    document.getElementById('statusDot').classList.add('erro');
    document.getElementById('ultimaAtualizacao').textContent = 'Erro ao ler Apps Script';
  } finally {
    carregando = false;
  }
}

iniciarGraficos();
atualizarDados();
setInterval(atualizarDados, 1000);