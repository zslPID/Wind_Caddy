# Wind_Caddy
A webapp that can show the direction of the wind live

Think of it as a caddy that only talks about wind. Open it on your iPhone, point at the target, and it tells you what the wind will do to your shot.

## How it works

1. **Open the app.** It gets your rough location, then live wind, gusts and temperature from [Open-Meteo](https://open-meteo.com/) (free, no account needed). It checks for new data every 5 minutes.
2. **Point the phone at the target.** The arrow turns live with your phone, like a compass. Up is where you're pointing, and the arrow shows which way the wind is blowing across your shot.
3. **Read the line.** Under the arrow is a plain line like *"12 mph, into you from the left"*, with wind speed, gusts and temperature below it.

4. **See how it plays.** Below that is one number for wind and temperature together, like *"Plays about 8% longer"*, and which way to aim, like *"Aim a touch left"*. The arrow is exact, but the words and the number use 8 slices of 45°, so they only change when you turn into a new slice.

These are rules of thumb against a calm 75°F day:
- Headwind: about 1% longer per mph.
- Tailwind: about 0.5% shorter per mph.
- Temperature: about 1% longer for every 10°F colder than 75°F, and shorter when warmer.
- Crosswind: under 3 mph aim straight, under 10 mph aim a touch into the wind, more than that aim well into it.

On iPhone, tap **Enable compass** once the first time so Safari lets the page read the compass. After that there's nothing to tap.

No typing and no GPS course maps. Just open and point.

## Try it

The app is a plain static site (`index.html`, `style.css`, `app.js`) hosted on GitHub Pages at https://zslpid.github.io/Wind_Caddy/. It needs HTTPS, because Safari only gives location and compass access to secure pages.

## Honest limits

- **Weather is for the area, not your exact spot.** Open-Meteo data covers the general area and refreshes about every 15 minutes, so trees, hills and buildings can make the wind on the tee different.
- **The compass can be thrown off.** Magnetic phone cases, mounts or nearby metal can skew the reading.
- **The compass points to magnetic north.** Wind direction is measured from true north, so where the difference is large (about 15° around Seattle) the arrow can be a little off.
- **iPhone asks once.** Safari asks for permission to use the compass the first time you tap Enable compass.

## License

MIT, see [LICENSE](LICENSE).
