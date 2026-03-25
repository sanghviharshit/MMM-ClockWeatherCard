const NodeHelper = require("node_helper");
const Log = require("logger");

module.exports = NodeHelper.create({
	cachedData: null,
	cacheTimestamp: 0,
	cacheTTL: 5 * 60 * 1000, // 5 minutes

	start () {
		Log.log(`Starting node helper for: ${this.name}`);
	},

	socketNotificationReceived (notification, payload) {
		if (notification === "WEATHER_CARD_FETCH") {
			this.fetchWeather(payload);
		}
	},

	async fetchWeather (config) {
		const now = Date.now();
		if (this.cachedData && (now - this.cacheTimestamp) < this.cacheTTL) {
			this.sendSocketNotification("WEATHER_CARD_DATA", this.cachedData);
			return;
		}

		const url = `${config.apiBase}/forecast/${config.apiKey}/${config.lat},${config.lon}?units=${config.units}&lang=${config.lang}`;

		try {
			const response = await fetch(url);
			if (!response.ok) {
				throw new Error(`PirateWeather API returned ${response.status}: ${response.statusText}`);
			}

			const data = await response.json();

			if (!data.currently || !data.daily || !data.daily.data) {
				throw new Error("Invalid response structure from PirateWeather API");
			}

			const forecastRows = config.forecastRows || config.forecastDays || 5;

			const result = {
				current: {
					temperature: data.currently.temperature,
					apparentTemperature: data.currently.apparentTemperature,
					humidity: data.currently.humidity,
					icon: data.currently.icon,
					summary: data.currently.summary,
					windSpeed: data.currently.windSpeed,
					windBearing: data.currently.windBearing,
					uvIndex: data.currently.uvIndex,
					precipProbability: data.currently.precipProbability
				},
				daily: data.daily.data.slice(0, forecastRows).map((day) => ({
					time: day.time,
					temperatureHigh: day.temperatureMax,
					temperatureLow: day.temperatureMin,
					icon: day.icon,
					summary: day.summary,
					precipProbability: day.precipProbability,
					humidity: day.humidity
				})),
				hourly: data.hourly && data.hourly.data
					? data.hourly.data.slice(0, forecastRows).map((hour) => ({
						time: hour.time,
						temperature: hour.temperature,
						icon: hour.icon,
						summary: hour.summary,
						precipProbability: hour.precipProbability,
						humidity: hour.humidity
					}))
					: [],
				timestamp: now
			};

			this.cachedData = result;
			this.cacheTimestamp = now;
			this.sendSocketNotification("WEATHER_CARD_DATA", result);
		} catch (error) {
			Log.error(`[MMM-ClockWeatherCard] ${error.message}`);
			this.sendSocketNotification("WEATHER_CARD_ERROR", { message: error.message });
		}
	}
});
