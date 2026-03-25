Module.register("MMM-ClockWeatherCard", {
	defaults: {
		apiKey: "",
		apiBase: "https://api.pirateweather.net",
		lat: 0,
		lon: 0,
		units: "si",
		lang: config.language || "en",
		updateInterval: 15 * 60 * 1000,
		animationSpeed: 1000,
		forecastDays: 5,
		timeFormat: config.timeFormat || 24,
		showHumidity: true,
		showFeelsLike: true,
		showClock: true,
		showDate: true,
		dateFormat: "ddd, DD.MM.YY",
		colored: false,
		tempColorMin: -20,
		tempColorMax: 40,
		animatedIcon: true,
		hideTodaySection: false,
		hideForecastSection: false,
		showDecimal: false,
		hourlyForecast: false,
		forecastRows: 5
	},

	weatherData: null,
	loaded: false,
	error: null,

	getStyles () {
		return ["MMM-ClockWeatherCard.css"];
	},

	getScripts () {
		return ["moment.js"];
	},

	start () {
		Log.info(`Starting module: ${this.name}`);
		this.requestWeather();
		this.scheduleWeatherUpdate();
		this.scheduleClockUpdate();
	},

	requestWeather () {
		this.sendSocketNotification("WEATHER_CARD_FETCH", this.config);
	},

	scheduleWeatherUpdate () {
		setInterval(() => {
			this.requestWeather();
		}, this.config.updateInterval);
	},

	scheduleClockUpdate () {
		const self = this;
		const now = moment();
		const nextMinute = moment().endOf("minute").add(1, "ms");
		const delay = nextMinute.diff(now);

		setTimeout(() => {
			self.updateDom();
			setInterval(() => {
				self.updateDom();
			}, 60 * 1000);
		}, delay);
	},

	socketNotificationReceived (notification, payload) {
		if (notification === "WEATHER_CARD_DATA") {
			this.weatherData = payload;
			this.loaded = true;
			this.error = null;
			this.updateDom(this.config.animationSpeed);
		} else if (notification === "WEATHER_CARD_ERROR") {
			this.error = payload.message;
			this.updateDom(this.config.animationSpeed);
		}
	},

	getDom () {
		const wrapper = document.createElement("div");
		wrapper.className = "weather-card";

		if (!this.loaded) {
			wrapper.innerHTML = "<div class=\"weather-card-loading dimmed light small\">Loading weather...</div>";
			return wrapper;
		}

		if (this.error) {
			wrapper.innerHTML = `<div class="weather-card-error dimmed light small">${this.error}</div>`;
			return wrapper;
		}

		if (!this.config.hideTodaySection) {
			wrapper.appendChild(this.buildCurrentSection());
		}
		if (!this.config.hideForecastSection) {
			wrapper.appendChild(this.buildForecastSection());
		}

		return wrapper;
	},

	buildCurrentSection () {
		const section = document.createElement("div");
		section.className = "weather-card-current";

		// Left: large animated weather icon
		const iconContainer = document.createElement("div");
		iconContainer.className = "weather-card-icon";
		iconContainer.innerHTML = this.getSvgIcon(this.weatherData.current.icon, true);

		// Right: info panel
		const info = document.createElement("div");
		info.className = "weather-card-info";

		// Summary + temperature on one line
		const summaryLine = document.createElement("div");
		summaryLine.className = "weather-card-summary-line";
		const summaryText = this.weatherData.current.summary || "";
		summaryLine.textContent = `${summaryText}, ${this.formatTemp(this.weatherData.current.temperature)}`;
		info.appendChild(summaryLine);

		// Clock (large)
		if (this.config.showClock) {
			const clock = document.createElement("div");
			clock.className = "weather-card-clock";
			clock.textContent = moment().format(this.config.timeFormat === 12 ? "h:mm" : "HH:mm");
			info.appendChild(clock);
		}

		// Date
		if (this.config.showDate) {
			const date = document.createElement("div");
			date.className = "weather-card-date";
			date.textContent = moment().format(this.config.dateFormat);
			info.appendChild(date);
		}

		// Details row
		const details = document.createElement("div");
		details.className = "weather-card-details";
		const parts = [];
		if (this.config.showFeelsLike && this.weatherData.current.apparentTemperature != null) {
			parts.push(`Feels like ${this.formatTemp(this.weatherData.current.apparentTemperature)}`);
		}
		if (this.config.showHumidity && this.weatherData.current.humidity != null) {
			parts.push(`${Math.round(this.weatherData.current.humidity * 100)}%`);
		}
		if (parts.length > 0) {
			details.textContent = parts.join(" · ");
			info.appendChild(details);
		}

		section.appendChild(iconContainer);
		section.appendChild(info);

		return section;
	},

	buildForecastSection () {
		const section = document.createElement("div");
		section.className = "weather-card-forecast";

		if (this.config.hourlyForecast) {
			return this.buildHourlyForecast(section);
		}
		return this.buildDailyForecast(section);
	},

	buildDailyForecast (section) {
		const daily = this.weatherData.daily;
		if (!daily || daily.length === 0) return section;

		const allLows = daily.map((d) => d.temperatureLow);
		const allHighs = daily.map((d) => d.temperatureHigh);
		const globalMin = Math.min(...allLows);
		const globalMax = Math.max(...allHighs);
		const globalRange = globalMax - globalMin || 1;

		const today = moment().startOf("day");

		daily.forEach((day) => {
			const dayMoment = moment.unix(day.time);
			const isToday = dayMoment.isSame(today, "day");

			const row = document.createElement("div");
			row.className = "weather-card-forecast-row";

			// Day name
			const dayLabel = document.createElement("span");
			dayLabel.className = "forecast-day";
			dayLabel.textContent = isToday ? "Today" : dayMoment.format("ddd");
			row.appendChild(dayLabel);

			// Weather icon (small, static SVG)
			const iconWrap = document.createElement("span");
			iconWrap.className = "forecast-icon";
			iconWrap.innerHTML = this.getSvgIcon(day.icon, false);
			row.appendChild(iconWrap);

			// Low temp
			const low = document.createElement("span");
			low.className = "forecast-temp-low";
			low.textContent = this.formatTemp(day.temperatureLow);
			row.appendChild(low);

			// Bar container
			const barContainer = document.createElement("div");
			barContainer.className = "forecast-bar-container";

			const bar = document.createElement("div");
			bar.className = "forecast-bar";
			const barLeft = ((day.temperatureLow - globalMin) / globalRange) * 100;
			const barWidth = ((day.temperatureHigh - day.temperatureLow) / globalRange) * 100;
			bar.style.left = `${barLeft}%`;
			bar.style.width = `${Math.max(barWidth, 3)}%`;
			bar.style.background = `linear-gradient(to right, ${this.tempToColor(day.temperatureLow)}, ${this.tempToColor(day.temperatureHigh)})`;
			barContainer.appendChild(bar);

			// Current temperature dot (today only)
			if (isToday && this.weatherData.current) {
				const currentTemp = this.weatherData.current.temperature;
				if (currentTemp >= day.temperatureLow && currentTemp <= day.temperatureHigh) {
					const dot = document.createElement("div");
					dot.className = "forecast-bar-dot";
					const dayRange = day.temperatureHigh - day.temperatureLow || 1;
					const dotPosInBar = ((currentTemp - day.temperatureLow) / dayRange) * barWidth;
					dot.style.left = `${barLeft + dotPosInBar}%`;
					barContainer.appendChild(dot);
				}
			}

			row.appendChild(barContainer);

			// High temp
			const high = document.createElement("span");
			high.className = "forecast-temp-high";
			high.textContent = this.formatTemp(day.temperatureHigh);
			row.appendChild(high);

			section.appendChild(row);
		});

		return section;
	},

	buildHourlyForecast (section) {
		const hourly = this.weatherData.hourly;
		if (!hourly || hourly.length === 0) return section;

		const allTemps = hourly.map((h) => h.temperature);
		const globalMin = Math.min(...allTemps);
		const globalMax = Math.max(...allTemps);
		const globalRange = globalMax - globalMin || 1;

		const now = moment();

		hourly.forEach((hour, index) => {
			const hourMoment = moment.unix(hour.time);

			const row = document.createElement("div");
			row.className = "weather-card-forecast-row";

			// Time label
			const timeLabel = document.createElement("span");
			timeLabel.className = "forecast-day";
			timeLabel.textContent = index === 0 ? "Now" : hourMoment.format(this.config.timeFormat === 12 ? "ha" : "HH:mm");
			row.appendChild(timeLabel);

			// Weather icon
			const iconWrap = document.createElement("span");
			iconWrap.className = "forecast-icon";
			iconWrap.innerHTML = this.getSvgIcon(hour.icon, false);
			row.appendChild(iconWrap);

			// Temp (single value for hourly, shown on left)
			const temp = document.createElement("span");
			temp.className = "forecast-temp-low";
			temp.textContent = this.formatTemp(hour.temperature);
			row.appendChild(temp);

			// Bar container — single point bar for hourly
			const barContainer = document.createElement("div");
			barContainer.className = "forecast-bar-container";

			const bar = document.createElement("div");
			bar.className = "forecast-bar";
			const barLeft = ((hour.temperature - globalMin) / globalRange) * 100;
			bar.style.left = "0%";
			bar.style.width = `${Math.max(barLeft, 3)}%`;
			bar.style.background = this.tempToColor(hour.temperature);
			barContainer.appendChild(bar);

			// Current indicator on first row
			if (index === 0) {
				const dot = document.createElement("div");
				dot.className = "forecast-bar-dot";
				dot.style.left = `${barLeft}%`;
				barContainer.appendChild(dot);
			}

			row.appendChild(barContainer);

			// Empty high temp placeholder for alignment
			const spacer = document.createElement("span");
			spacer.className = "forecast-temp-high";
			row.appendChild(spacer);

			section.appendChild(row);
		});

		return section;
	},

	getSvgIcon (pirateIcon, large) {
		const size = large ? 100 : 22;
		const animated = large && this.config.animatedIcon;
		const icons = this.svgIcons();
		const svg = icons[pirateIcon] || icons["cloudy"];
		return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" class="wc-icon ${animated ? "wc-icon-large" : "wc-icon-small"}">${svg}</svg>`;
	},

	svgIcons () {
		// Color vars for icon elements
		const sun = "#F5C636";
		const moon = "#C4C9CC";
		const cloud = "#C4C9CC";
		const rain = "#7CB3D4";
		const snow = "#D4E5F7";
		const sleet = "#A8C8E0";

		return {
			"clear-day": `
				<g class="wc-sun">
					<circle cx="50" cy="50" r="16" fill="${sun}" opacity="0.9"/>
					<g class="wc-sun-rays" stroke="${sun}" stroke-width="3.5" stroke-linecap="round" fill="none">
						<line x1="50" y1="14" x2="50" y2="24"/>
						<line x1="50" y1="76" x2="50" y2="86"/>
						<line x1="14" y1="50" x2="24" y2="50"/>
						<line x1="76" y1="50" x2="86" y2="50"/>
						<line x1="24.5" y1="24.5" x2="31.6" y2="31.6"/>
						<line x1="68.4" y1="68.4" x2="75.5" y2="75.5"/>
						<line x1="75.5" y1="24.5" x2="68.4" y2="31.6"/>
						<line x1="31.6" y1="68.4" x2="24.5" y2="75.5"/>
					</g>
				</g>`,
			"clear-night": `
				<g class="wc-moon">
					<path d="M55 20 A30 30 0 1 0 80 55 A22 22 0 1 1 55 20Z" fill="${moon}" opacity="0.85"/>
					<circle cx="30" cy="30" r="1.5" fill="${moon}" opacity="0.5" class="wc-star wc-star-1"/>
					<circle cx="75" cy="25" r="1" fill="${moon}" opacity="0.4" class="wc-star wc-star-2"/>
					<circle cx="22" cy="55" r="1.2" fill="${moon}" opacity="0.3" class="wc-star wc-star-3"/>
				</g>`,
			"rain": `
				<g>
					<path d="M25 58 Q25 42 38 38 Q40 26 54 26 Q68 26 70 40 Q82 42 82 56 Q82 66 72 66 L32 66 Q22 66 25 58Z" fill="${cloud}" opacity="0.8"/>
					<g class="wc-rain">
						<line x1="38" y1="72" x2="34" y2="86" stroke="${rain}" stroke-width="2.5" stroke-linecap="round"/>
						<line x1="52" y1="72" x2="48" y2="86" stroke="${rain}" stroke-width="2.5" stroke-linecap="round"/>
						<line x1="66" y1="72" x2="62" y2="86" stroke="${rain}" stroke-width="2.5" stroke-linecap="round"/>
					</g>
				</g>`,
			"snow": `
				<g>
					<path d="M25 55 Q25 40 38 36 Q40 24 54 24 Q68 24 70 38 Q82 40 82 54 Q82 64 72 64 L32 64 Q22 64 25 55Z" fill="${cloud}" opacity="0.8"/>
					<g class="wc-snow">
						<circle cx="38" cy="76" r="3" fill="${snow}" opacity="0.9"/>
						<circle cx="54" cy="80" r="2.5" fill="${snow}" opacity="0.7"/>
						<circle cx="68" cy="74" r="3" fill="${snow}" opacity="0.8"/>
					</g>
				</g>`,
			"sleet": `
				<g>
					<path d="M25 55 Q25 40 38 36 Q40 24 54 24 Q68 24 70 38 Q82 40 82 54 Q82 64 72 64 L32 64 Q22 64 25 55Z" fill="${cloud}" opacity="0.8"/>
					<g class="wc-rain">
						<line x1="40" y1="72" x2="37" y2="84" stroke="${sleet}" stroke-width="2.5" stroke-linecap="round"/>
						<circle cx="56" cy="78" r="2.5" fill="${snow}" opacity="0.8"/>
						<line x1="68" y1="72" x2="65" y2="84" stroke="${sleet}" stroke-width="2.5" stroke-linecap="round"/>
					</g>
				</g>`,
			"wind": `
				<g class="wc-wind">
					<path d="M20 40 Q50 40 60 32 Q68 26 74 32" fill="none" stroke="${cloud}" stroke-width="3" stroke-linecap="round"/>
					<path d="M15 52 Q55 52 65 52 Q78 52 78 42" fill="none" stroke="${cloud}" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
					<path d="M22 64 Q52 64 58 58 Q64 52 72 58" fill="none" stroke="${cloud}" stroke-width="3" stroke-linecap="round" opacity="0.5"/>
				</g>`,
			"fog": `
				<g class="wc-fog">
					<line x1="18" y1="36" x2="82" y2="36" stroke="${cloud}" stroke-width="3.5" stroke-linecap="round" opacity="0.4"/>
					<line x1="22" y1="48" x2="78" y2="48" stroke="${cloud}" stroke-width="3.5" stroke-linecap="round" opacity="0.6"/>
					<line x1="18" y1="60" x2="82" y2="60" stroke="${cloud}" stroke-width="3.5" stroke-linecap="round" opacity="0.8"/>
					<line x1="26" y1="72" x2="74" y2="72" stroke="${cloud}" stroke-width="3.5" stroke-linecap="round" opacity="0.5"/>
				</g>`,
			"cloudy": `
				<g class="wc-cloud-drift">
					<path d="M22 62 Q22 46 36 42 Q38 28 54 28 Q70 28 72 44 Q86 46 86 60 Q86 72 74 72 L32 72 Q20 72 22 62Z" fill="${cloud}" opacity="0.85"/>
				</g>`,
			"partly-cloudy-day": `
				<g>
					<g class="wc-sun" transform="translate(-8,-10) scale(0.7)">
						<circle cx="50" cy="50" r="14" fill="${sun}" opacity="0.85"/>
						<g class="wc-sun-rays" stroke="${sun}" stroke-width="3" stroke-linecap="round" fill="none">
							<line x1="50" y1="18" x2="50" y2="28"/>
							<line x1="50" y1="72" x2="50" y2="82"/>
							<line x1="18" y1="50" x2="28" y2="50"/>
							<line x1="72" y1="50" x2="82" y2="50"/>
							<line x1="27" y1="27" x2="34" y2="34"/>
							<line x1="66" y1="66" x2="73" y2="73"/>
							<line x1="73" y1="27" x2="66" y2="34"/>
							<line x1="34" y1="66" x2="27" y2="73"/>
						</g>
					</g>
					<g class="wc-cloud-drift">
						<path d="M22 68 Q22 54 34 50 Q36 38 50 38 Q64 38 66 52 Q78 54 78 66 Q78 76 68 76 L30 76 Q20 76 22 68Z" fill="${cloud}" opacity="0.9"/>
					</g>
				</g>`,
			"partly-cloudy-night": `
				<g>
					<g class="wc-moon" transform="translate(-4,-8) scale(0.55)">
						<path d="M55 20 A30 30 0 1 0 80 55 A22 22 0 1 1 55 20Z" fill="${moon}" opacity="0.75"/>
					</g>
					<g class="wc-cloud-drift">
						<path d="M22 68 Q22 54 34 50 Q36 38 50 38 Q64 38 66 52 Q78 54 78 66 Q78 76 68 76 L30 76 Q20 76 22 68Z" fill="${cloud}" opacity="0.9"/>
					</g>
				</g>`
		};
	},

	formatTemp (temp) {
		if (this.config.showDecimal) {
			return `${Math.round(temp * 10) / 10}°`;
		}
		return `${Math.round(temp)}°`;
	},

	tempToColor (temp) {
		let min = this.config.tempColorMin;
		let max = this.config.tempColorMax;
		if (this.config.units === "us" && min === -20 && max === 40) {
			min = 0;
			max = 105;
		}
		const clamped = Math.max(min, Math.min(max, temp));
		const ratio = (clamped - min) / (max - min);

		if (this.config.colored) {
			const hue = 240 - (ratio * 240);
			return `hsl(${Math.round(hue)}, 80%, 55%)`;
		}
		const lightness = 30 + (ratio * 55);
		return `hsl(0, 0%, ${Math.round(lightness)}%)`;
	}
});
