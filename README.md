# Departure web front end

This repository contains the Vue 3 web front end for the [Departure web API server](https://github.com/spujadas/departure-python).

![Departure web front end - SNCF Montparnasse](https://raw.githubusercontent.com/spujadas/departure-python/master/docs/images/departure-web-sncf-montparnasse.gif)

The front end supports the following operators:

- [London Underground](https://tfl.gov.uk/modes/tube/) (UK),
- [National Rail](https://www.nationalrail.co.uk/) (UK),
- [Nederlandse Spoorwegen](https://www.ns.nl/) (Netherlands),
- [Île-de-France Mobilités (IDFM)](https://www.iledefrance-mobilites.fr/) (France),
- [SNCF](https://www.sncf.com/) (France) — shown only when the provider is enabled server-side.
- Flights near a location (adsb.fi, adsbdb, hexdb.io; places © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)).

Disabled operators are hidden automatically: the front end calls `GET /providers` on startup and filters its operator list accordingly.



### Production use (recommended)

Build the front end once, then serve it as static files through `departure-web`:

```
cd departure-front-end
npm install
npm run build

# Then start departure-web pointing at the built files:
set DEPARTURE_STATIC_WEBROOT=<path-to>/departure-front-end/dist
departure-web          # UI + API both on http://localhost:8000
```

With `departure` 2.2.0 or later, the path can also be given as `web.static_webroot` in its configuration file, or with `departure-web --web-static-webroot <path>`.



### Development

Install [Node.js](https://nodejs.org/) and then:

```
npm install
npm run dev      # Vite dev server with hot reload
```

The dev server uses same-origin relative API paths, so it must be proxied to a running `departure-web` instance or served from the same origin as the API.



### Build

To compile and minify for production:

```
npm run build
```

The bundled app is written to the `dist/` subdirectory.



### About

Written by [Sébastien Pujadas](https://pujadas.net/), released under the [MIT license](https://github.com/spujadas/departure-python/blob/master/LICENSE).

All product names, logos, and brands are property of their respective owners. All company, product and service names used in this project are for identification purposes only. Use of these names, logos, and brands does not imply endorsement.

Powered by TfL Open Data. Contains OS data © Crown copyright and database rights 2016' and Geomni UK Map data © and database rights [2019].

Powered by [National Rail Enquiries](https://www.nationalrail.co.uk/).
