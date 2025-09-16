# TradingView Lightweight Charts with CSV Data

This project demonstrates how to use the TradingView Lightweight Charts library to display financial data from a CSV file.

## How to Use

1.  **Provide your data:**
    *   Open the `data.csv` file.
    *   Replace the sample data with your own historical data.
    *   The CSV file must have the following format: `datetime,open,high,low,close,volume`
    *   The `datetime` format must be `YYYY-MM-DD HH:mm:ss+TZ`, for example: `2020-03-02 09:15:00+05:30`.

2.  **Open the chart:**
    *   Open the `index.html` file in your web browser.
    *   The chart will display the data from the `data.csv` file.

## Customization

*   **Chart Appearance:** You can customize the appearance of the chart by modifying the options in the `chart.js` file. Refer to the [Lightweight Charts documentation](https://tradingview.github.io/lightweight-charts/docs/customization) for more details.
*   **Data Source:** If you want to change the name or location of your data file, update the `fetch('data.csv')` line in `chart.js` to point to your new file.

## Files

*   `index.html`: The main HTML file that contains the chart container.
*   `chart.js`: The JavaScript file that contains the logic for creating and populating the chart.
*   `data.csv`: The CSV file that contains the historical data.
