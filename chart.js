// Get the chart container element from the HTML
const chartContainer = document.getElementById('chart-container');

// Create a new chart instance
const chart = LightweightCharts.createChart(chartContainer, {
    width: chartContainer.clientWidth,
    height: chartContainer.clientHeight,
    layout: {
        backgroundColor: '#ffffff',
        textColor: 'rgba(33, 56, 77, 1)',
    },
    grid: {
        vertLines: {
            color: 'rgba(197, 203, 206, 0.5)',
        },
        horzLines: {
            color: 'rgba(197, 203, 206, 0.5)',
        },
    },
    crosshair: {
        mode: LightweightCharts.CrosshairMode.Normal,
    },
    rightPriceScale: {
        borderColor: 'rgba(197, 203, 206, 0.8)',
    },
    timeScale: {
        borderColor: 'rgba(197, 203, 206, 0.8)',
        timeVisible: true,
        secondsVisible: false,
    },
});

// Add a candlestick series to the chart
const candlestickSeries = chart.addCandlestickSeries({
  upColor: '#00ff00',
  downColor: '#ff0000',
  borderDownColor: '#ff0000',
  borderUpColor: '#00ff00',
  wickDownColor: '#ff0000',
  wickUpColor: '#00ff00',
});

// --- Data Structures Comments ---
// CandleData: { dateTime: string, timestamp: number, open: number, high: number, low: number, close: number, volume: number }
// EMAData: CandleData & { ema20?: number }
// CPRData: { pivot: number, r1: number, s1: number, r2: number, s2: number, r3: number, s3: number, tc: number, bc: number, date: string }

// --- Indicator and Parsing Functions ---

/**
 * Parses CSV content into an array of CandleData objects.
 * @param {string} csvContent - The CSV content as a string.
 * @returns {Array<Object>} An array of candle data points.
 */
function parseCSV(csvContent) {
  const lines = csvContent.trim().split('\n');
  const data = [];
  const startIndex = lines[0].toLowerCase().includes('datetime') || lines[0].toLowerCase().includes('date') ? 1 : 0;

  for (let i = startIndex; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const columns = line.split(',');
    if (columns.length < 6) continue;

    const dateTimeStr = columns[0].trim();
    let timestamp = new Date(dateTimeStr).getTime();

    const open = parseFloat(columns[1]);
    const high = parseFloat(columns[2]);
    const low = parseFloat(columns[3]);
    const close = parseFloat(columns[4]);
    const volume = parseFloat(columns[5]) || 0;

    if (isNaN(timestamp) || isNaN(open) || isNaN(high) || isNaN(low) || isNaN(close)) continue;

    data.push({
        dateTime: dateTimeStr,
        timestamp,
        open,
        high,
        low,
        close,
        volume
    });
  }
  return data.sort((a, b) => a.timestamp - b.timestamp);
}

/**
 * Calculates the 20-period Exponential Moving Average (EMA).
 * @param {Array<Object>} data - Array of CandleData.
 * @param {number} period - The EMA period.
 * @returns {Array<Object>} Array of EMAData.
 */
function calculateEMA(data, period = 20) {
  if (data.length === 0) return [];
  const result = [];
  const multiplier = 2 / (period + 1);
  let sma = 0;
  const smaLength = Math.min(period, data.length);
  for (let i = 0; i < smaLength; i++) {
    sma += data[i].close;
  }
  sma /= smaLength;

  for (let i = 0; i < data.length; i++) {
    const candle = { ...data[i] };
    if (i < period - 1) {
      let tempSma = 0;
      for (let j = 0; j <= i; j++) {
        tempSma += data[j].close;
      }
      candle.ema20 = tempSma / (i + 1);
    } else if (i === period - 1) {
      candle.ema20 = sma;
    } else {
      const previousEMA = result[i - 1].ema20;
      candle.ema20 = (candle.close * multiplier) + (previousEMA * (1 - multiplier));
    }
    result.push(candle);
  }
  return result;
}

/**
 * Groups candle data by date.
 * @param {Array<Object>} data - Array of CandleData.
 * @returns {Object} A record of CandleData arrays grouped by date string.
 */
function groupByDate(data) {
  const grouped = {};
  data.forEach(candle => {
    const date = new Date(candle.timestamp);
    const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    if (!grouped[dateKey]) {
      grouped[dateKey] = [];
    }
    grouped[dateKey].push(candle);
  });
  Object.keys(grouped).forEach(date => {
    grouped[date].sort((a, b) => a.timestamp - b.timestamp);
  });
  return grouped;
}

/**
 * Calculates Central Pivot Range (CPR).
 * @param {Array<Object>} data - Array of CandleData.
 * @returns {Array<Object>} Array of CPRData.
 */
function calculateCPR(data) {
  if (data.length === 0) return [];
  const cprData = [];
  const dailyData = groupByDate(data);
  const sortedDates = Object.keys(dailyData).sort();

  for (let index = 0; index < sortedDates.length - 1; index++) {
    const date = sortedDates[index];
    const nextDate = sortedDates[index + 1];
    const candles = dailyData[date];
    if (candles.length === 0) continue;

    const high = Math.max(...candles.map(c => c.high));
    const low = Math.min(...candles.map(c => c.low));
    const close = candles[candles.length - 1].close;

    const pivot = (high + low + close) / 3;
    const bc = (high + low) / 2;
    const tc = (pivot - bc) + pivot;
    const s1 = (2 * pivot) - high;
    const s2 = pivot - (high - low);
    const s3 = low - 2 * (high - pivot);
    const r1 = (2 * pivot) - low;
    const r2 = pivot + (high - low);
    const r3 = high + 2 * (pivot - low);

    cprData.push({ pivot, r1, s1, r2, s2, r3, s3, tc, bc, date: nextDate });
  }
  return cprData.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}


// --- Data Loading and Charting ---

fetch('data.csv')
    .then(response => response.text())
    .then(csvContent => {
        // 1. Parse CSV data
        const parsedData = parseCSV(csvContent);

        // 2. Format for candlestick series
        const candlestickData = parsedData.map(d => ({
            time: d.timestamp / 1000, // Convert to seconds for TV chart
            open: d.open,
            high: d.high,
            low: d.low,
            close: d.close,
        }));
        candlestickSeries.setData(candlestickData);

        // 3. Calculate and plot 20 EMA
        const emaData = calculateEMA(parsedData);
        const emaLineData = emaData.map(d => ({
            time: d.timestamp / 1000,
            value: d.ema20,
        }));
        const emaSeries = chart.addLineSeries({ color: 'blue', lineWidth: 2, title: 'EMA 20' });
        emaSeries.setData(emaLineData);

        // 4. Calculate and plot CPR lines using line series
        const cprData = calculateCPR(parsedData);
        const dailyData = groupByDate(parsedData);

        const cprLevels = {
            pivot: { color: 'orange', series: null, data: [] },
            r1: { color: 'green', series: null, data: [] },
            s1: { color: 'red', series: null, data: [] },
            r2: { color: 'darkgreen', series: null, data: [] },
            s2: { color: 'darkred', series: null, data: [] },
            r3: { color: 'blue', series: null, data: [] },
            s3: { color: 'darkblue', series: null, data: [] },
            tc: { color: 'purple', series: null, data: [] },
            bc: { color: 'purple', series: null, data: [] },
        };

        // Create series for each CPR level
        for (const level in cprLevels) {
            cprLevels[level].series = chart.addLineSeries({
                color: cprLevels[level].color,
                lineWidth: 1,
                lineStyle: LightweightCharts.LineStyle.Dashed,
                priceLineVisible: false,
                lastValueVisible: false,
                crosshairMarkerVisible: false,
            });
        }

        cprData.forEach(cpr => {
            const date = cpr.date;
            const dayCandles = dailyData[date];
            if (!dayCandles || dayCandles.length === 0) return;

            dayCandles.forEach(candle => {
                const time = candle.timestamp / 1000;
                for (const level in cprLevels) {
                    if (cpr[level] !== undefined) {
                        cprLevels[level].data.push({ time: time, value: cpr[level] });
                    }
                }
            });
        });

        // Set data for each CPR series
        for (const level in cprLevels) {
            cprLevels[level].series.setData(cprLevels[level].data);
        }

        chart.timeScale().fitContent();
    })
    .catch(error => console.error('Error loading the CSV file:', error));

// Auto-resize the chart when the window is resized
window.addEventListener('resize', () => {
    chart.resize(chartContainer.clientWidth, chartContainer.clientHeight);
});
