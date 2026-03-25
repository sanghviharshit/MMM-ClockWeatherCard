# MMM-ClockWeatherCard

A [MagicMirror²](https://magicmirror.builders/) module that displays the current weather, clock, date, and a multi-day forecast with temperature range bars. The visual design is inspired by the [clock-weather-card](https://github.com/pkissling/clock-weather-card) for Home Assistant by [Patrick Kissling](https://github.com/pkissling).

Weather data is provided by the [PirateWeather API](https://pirateweather.net/).

## Screenshots

### Default (Grayscale)
![Grayscale mode — daily forecast with temperature bars](screenshots/screenshot-grayscale.png)

```javascript
{
  module: "MMM-ClockWeatherCard",
  position: "middle_center",
  config: {
    apiKey: "YOUR_PIRATEWEATHER_API_KEY",
    lat: 47.6062,
    lon: -122.3321,
    units: "us",
    forecastDays: 5,
    timeFormat: 12,
    showHumidity: true,
    showFeelsLike: true
  }
}
```

### Colored Mode (`colored: true`)
![Colored mode — blue-to-green temperature gradients](screenshots/screenshot-colored.png)

```javascript
{
  module: "MMM-ClockWeatherCard",
  position: "middle_center",
  config: {
    apiKey: "YOUR_PIRATEWEATHER_API_KEY",
    lat: 47.6062,
    lon: -122.3321,
    units: "us",
    forecastDays: 5,
    timeFormat: 12,
    showHumidity: true,
    showFeelsLike: true,
    colored: true
  }
}
```

### Hourly Forecast (`hourlyForecast: true, colored: true`)
![Hourly forecast with colored bars](screenshots/screenshot-hourly-colored.png)

```javascript
{
  module: "MMM-ClockWeatherCard",
  position: "middle_center",
  config: {
    apiKey: "YOUR_PIRATEWEATHER_API_KEY",
    lat: 47.6062,
    lon: -122.3321,
    units: "us",
    forecastDays: 5,
    timeFormat: 12,
    showHumidity: true,
    showFeelsLike: true,
    colored: true,
    hourlyForecast: true
  }
}
```

## Features

- Large animated SVG weather icon for current conditions
- Current temperature and weather summary
- Built-in clock and date display (updates every minute)
- "Feels like" temperature and humidity
- Multi-day forecast with gradient temperature bars
- Current temperature indicator dot on today's forecast bar
- Grayscale by default (optimized for MagicMirror's dark mirror aesthetic)
- Optional color mode with blue-to-red temperature gradients
- Hourly or daily forecast mode
- Configurable section visibility (hide today/forecast independently)
- Optional decimal temperature display

## Installation

1. Navigate to your MagicMirror modules directory:

   ```bash
   cd ~/MagicMirror/modules
   ```

2. Create the module directory (if it doesn't exist):

   ```bash
   mkdir MMM-ClockWeatherCard
   ```

3. Copy `MMM-ClockWeatherCard.js`, `MMM-ClockWeatherCard.css`, and `node_helper.js` into the directory.

4. Get a free API key from [PirateWeather](https://pirateweather.net/).

5. Add the module configuration to your `config/config.js` (see below).

## Configuration

Add the following to the `modules` array in your `config/config.js`:

```javascript
{
  module: "MMM-ClockWeatherCard",
  position: "top_right",
  config: {
    apiKey: "YOUR_PIRATEWEATHER_API_KEY",
    lat: 47.6062,
    lon: -122.3321,
    units: "us",
    forecastDays: 5,
    timeFormat: 12,
    showHumidity: true,
    showFeelsLike: true
  }
}
```

### Options

| Option           | Type    | Default              | Description                                                   |
| ---------------- | ------- | -------------------- | ------------------------------------------------------------- |
| `apiKey`         | string  | `""`                 | **Required.** Your PirateWeather API key.                     |
| `lat`            | number  | `0`                  | **Required.** Latitude of your location.                      |
| `lon`            | number  | `0`                  | **Required.** Longitude of your location.                     |
| `units`          | string  | `"si"`               | Unit system: `"si"` (Celsius) or `"us"` (Fahrenheit).         |
| `lang`           | string  | `config.language`    | Language for weather summaries (e.g. `"en"`, `"de"`).         |
| `updateInterval` | number  | `900000` (15 min)    | Weather data refresh interval in milliseconds.                |
| `animationSpeed` | number  | `1000`               | DOM update animation speed in milliseconds.                   |
| `forecastDays`   | number  | `5`                  | Number of forecast rows to display (alias for `forecastRows`). |
| `forecastRows`   | number  | `5`                  | Number of forecast rows to display.                           |
| `timeFormat`     | number  | `config.timeFormat`  | Clock format: `12` or `24`.                                   |
| `showHumidity`   | boolean | `true`               | Show current humidity percentage.                             |
| `showFeelsLike`  | boolean | `true`               | Show "feels like" apparent temperature.                       |
| `showClock`      | boolean | `true`               | Show the clock in the current weather section.                |
| `showDate`       | boolean | `true`               | Show the date in the current weather section.                 |
| `dateFormat`     | string  | `"ddd, DD.MM.YY"`   | Date format string (Moment.js format).                        |
| `colored`        | boolean | `false`              | Use color temperature gradients (blue-to-red) instead of grayscale. |
| `tempColorMin`   | number  | `-20`                | Temperature mapped to the cold end of the gradient (°C).      |
| `tempColorMax`   | number  | `40`                 | Temperature mapped to the warm end of the gradient (°C).      |
| `animatedIcon`   | boolean | `true`               | Whether the large weather icon should be animated.            |
| `hideTodaySection` | boolean | `false`            | Hides the today section (icon, clock, date, current weather). |
| `hideForecastSection` | boolean | `false`          | Hides the forecast section (temperature bars).                |
| `showDecimal`    | boolean | `false`              | Show temperatures with one decimal place instead of rounded.  |
| `hourlyForecast` | boolean | `false`              | Show hourly forecast instead of daily.                        |

> **Note:** When `units` is set to `"us"`, the temperature color range automatically adjusts to 0–105°F if the defaults are unchanged.

## How the Forecast Bars Work

Each row in the forecast section represents one day. The full-width background bar spans the global temperature range across all displayed days. The colored/filled portion shows that day's low-to-high range. On the "Today" row, a white dot indicates the current temperature.

This visualization approach is inspired by the [clock-weather-card](https://github.com/pkissling/clock-weather-card) and allows you to understand the weather trend for upcoming days at a single glance.

## Credits and Acknowledgments

- **[clock-weather-card](https://github.com/pkissling/clock-weather-card)** by [Patrick Kissling](https://github.com/pkissling) (MIT License) — The visual design of this module, including the layout with a large weather icon alongside a clock/date panel, and the forecast section with gradient temperature range bars and current temperature dot, is inspired by this excellent Home Assistant card.

- **[PirateWeather](https://pirateweather.net/)** — Free weather API providing forecast data. PirateWeather is a drop-in replacement for the Dark Sky API.

- **[MagicMirror²](https://magicmirror.builders/)** — The open source modular smart mirror platform by [Michael Teeuw](https://github.com/MichMich).

- **[weather-icons](https://github.com/basmilius/weather-icons)** by [Bas Milius](https://github.com/basmilius) (MIT License) — The animated weather icon concept from the clock-weather-card uses Bas Milius's weather icons. Our module uses custom inline SVGs inspired by these designs.

## License

MIT License. See the credits above for attribution of the original works that inspired this module.
