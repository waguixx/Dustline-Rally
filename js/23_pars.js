'use strict';
// reference times for the medals and the rivals. v10f: each country is set for the car a player has by then, with no upgrades
// (Brazil Besouro, Finland Quadrado, Italy and Kenya Gaivota, Sweden and Wales Opalão, Morocco and Japan Rebelde V8),
// measured with a lagged human-like driver on the side controls. An average drive in that car is about par x 1.20 in Brazil,
// rising to x 1.34 in Japan, so the top five (needs under par x 1.32) comes easily at first and asks for a better car or upgrades later.
const PARS = {"bra1":70.5,"bra2":82.35,"bra3":79.18,"bra4":69.25,"fi1":65.78,"fi2":88.08,"fi3":112.78,"it1":74.91,"it2":91.0,"it3":102.6,"ke1":67.62,"ke2":86.61,"ke3":107.65,"se1":79.26,"se2":97.57,"se3":114.66,"wa1":85.39,"wa2":100.22,"wa3":127.93,"ma1":79.59,"ma2":104.17,"ma3":125.16,"jp1":75.99,"jp2":103.43,"jp3":125.87}; // v10l: recalibrated for the slower pace (old par x perfect-bot time ratio) // tuned for one-touch driving
