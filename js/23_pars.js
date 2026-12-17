'use strict';
// reference times for the medals and the rivals. v10f: each country is set for the car a player has by then, with no upgrades
// (Brazil Besouro, Finland Quadrado, Italy and Kenya Gaivota, Sweden and Wales Opalão, Morocco and Japan Rebelde V8),
// measured with a lagged human-like driver on the side controls. An average drive in that car is about par x 1.20 in Brazil,
// rising to x 1.34 in Japan, so the top five (needs under par x 1.32) comes easily at first and asks for a better car or upgrades later.
const PARS = {"bra1":70.83,"bra2":83.4,"bra3":82.94,"bra4":75.13,"fi1":64.05,"fi2":85.52,"fi3":113.34,"it1":79.2,"it2":95.25,"it3":108.43,"ke1":66.8,"ke2":81.93,"ke3":102.56,"se1":74.59,"se2":92.4,"se3":110.21,"wa1":82.28,"wa2":98.84,"wa3":124.06,"ma1":75.35,"ma2":103.09,"ma3":120.69,"jp1":78.56,"jp2":108.37,"jp3":130.05}; // v11: recalibrated for the drift model: old par x new/old perfect-bot time, x1.057 so a lagged human-like driver on the side controls stands where they did
