# Wind_Caddy
A webapp that can show the direction of the wind live

Think of it as a caddy that only talks about wind. Open it on your iPhone, point at the target, and it tells you what the wind will do to your shot.

## How it works

1. **Open the app.** It gets your rough location, then live wind and temperature from [Open-Meteo](https://open-meteo.com/) (free, no account needed).
2. **Point and tap Aim.** Hold the phone toward the target and tap **Aim**. The phone's compass works out where the wind is coming from compared to your shot.
3. **Read the arrow.** A big arrow shows the wind relative to your line, with speed and gusts, plus a plain line like *"12 mph, into you from the left"*.
4. **Check your clubs (optional).** The Clubs screen shows how the wind changes each club's distance and sideways drift. It starts with rules of thumb, and later can use your own club carries and ball data.

No typing and no GPS course maps. Just open, aim, and read.

## Plan

- [ ] Wind screen (location, live wind, compass Aim, arrow)
- [ ] Clubs screen (distance and drift per club)
- [ ] Your own club data
- [ ] Optional extras

The app will be hosted on GitHub Pages, so it runs straight from Safari with nothing to install.

## Honest limits

- **Weather is for the area, not your exact spot.** Open-Meteo data covers the general area and refreshes about every 15 minutes, so trees, hills and buildings can make the wind on the tee different.
- **The compass can be thrown off.** Magnetic phone cases, mounts or nearby metal can skew the reading.
- **iPhone asks once.** Safari asks for permission to use the compass the first time you tap Aim.

## License

MIT, see [LICENSE](LICENSE).
