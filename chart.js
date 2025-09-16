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

// --- Data Loading and Parsing ---

// --- Data Loading and Parsing ---

// To use your own data, you can replace 'data.csv' with the path to your CSV file.
// Make sure your CSV file has the following format:
// YYYY-MM-DD HH:mm:ss+TZ,open,high,low,close,volume
// For example:
// 2020-03-02 09:15:00+05:30,29701.0,29778.65,29504.7,29504.7,0

// Fetch the CSV data from the 'data.csv' file
fetch('data.csv')
    .then(response => response.text())
    .then(data => {
        const parsedData = parseCsvData(data);
        candlestickSeries.setData(parsedData);
    })
    .catch(error => console.error('Error loading the CSV file:', error));

/**
 * Parses CSV data into an array of objects for the candlestick series.
 * @param {string} csvData - The CSV data as a string.
 * @returns {Array<Object>} An array of data points.
 */
function parseCsvData(csvData) {
    // Split by newline, accommodating both Windows and Unix line endings
    const lines = csvData.trim().split(/\r?\n/);
    const data = [];

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        const [datetime, open, high, low, close] = line.split(',');

        // The library requires time as a UTC timestamp.
        // The date is in 'YYYY-MM-DD HH:mm:ss+TZ' format.
        // We can parse it directly into a Date object.
        const date = new Date(datetime);

        // Convert to UTC timestamp in seconds
        const timestamp = date.getTime() / 1000;

        data.push({
            time: timestamp,
            open: parseFloat(open),
            high: parseFloat(high),
            low: parseFloat(low),
            close: parseFloat(close),
        });
    }

    return data;
}

// Auto-resize the chart when the window is resized
window.addEventListener('resize', () => {
    chart.resize(chartContainer.clientWidth, chartContainer.clientHeight);
});
