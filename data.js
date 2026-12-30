/* Just Landed — shared data + render logic. ATH verified; live express-bus feed via /api/airport (inbound arrivals at the airport stop, see worker.js). */

/* Greek wall-clock "now", whatever the visitor's own time zone: a Date whose local getters (getHours…) read Athens time.
   Always use this instead of new Date()/Date.now() for schedules — never mix the two. */
const GR_FMT=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Athens",year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric",second:"numeric",hourCycle:"h23"});
function nowGR(){
  const n=new Date(), p={}; for(const x of GR_FMT.formatToParts(n)) p[x.type]=+x.value;
  return new Date(p.year,p.month-1,p.day,p.hour,p.minute,p.second,n.getMilliseconds());
}
/* Exact express-bus departures and scheduled ride times: official OASA GTFS (data.gov.gr, feed published 18 Nov 2026, valid 9–30 Nov 2026).
   O = from the airport, R = to the airport. A list runs on past midnight: once the clock wraps, the rest belong to the next calendar day.
   Refresh when OASA changes its timetable (see HANDOVER.md). */
const tt=x=>x.split(" ");
const OASA={
  X95O:{sched:{kind:"times",byDay:{weekday:tt("03:55 04:45 05:00 05:30 05:45 06:00 06:15 06:30 06:45 07:00 07:15 07:30 07:45 08:00 08:15 08:30 08:45 09:00 09:15 09:30 09:40 09:50 10:05 10:20 10:30 10:45 10:55 11:10 11:25 11:40 11:55 12:05 12:20 12:30 12:40 12:55 13:10 13:25 13:40 13:55 14:10 14:20 14:35 14:50 15:00 15:15 15:30 15:45 15:55 16:10 16:20 16:30 16:45 17:00 17:15 17:30 17:40 17:55 18:05 18:20 18:30 18:45 19:00 19:15 19:30 19:45 20:00 20:20 20:40 20:55 21:10 21:25 21:40 21:55 22:10 22:25 22:45 23:00 23:15 23:30 23:45 00:00 00:15 00:30 00:45 01:05 01:25 01:50 02:10 02:30 02:50 03:10 03:35 04:15 04:35 05:15")}},bands:[{from:0,to:5,mins:50},{from:5,to:6,mins:55},{from:6,to:7,mins:65},{from:7,to:19,mins:70},{from:19,to:20,mins:65},{from:20,to:22,mins:60},{from:22,to:24,mins:55}]},
  X95R:{sched:{kind:"times",byDay:{weekday:tt("03:55 04:05 04:35 04:45 04:55 05:15 05:35 05:50 06:00 06:15 06:30 06:45 06:55 07:05 07:20 07:35 07:50 08:05 08:15 08:25 08:40 08:55 09:10 09:25 09:40 09:55 10:10 10:25 10:40 10:50 11:05 11:20 11:35 11:50 12:05 12:20 12:35 12:50 13:05 13:15 13:30 13:40 13:50 14:05 14:20 14:35 14:50 15:05 15:20 15:30 15:45 16:00 16:10 16:25 16:40 16:55 17:10 17:20 17:35 17:45 18:00 18:10 18:25 18:40 18:55 19:15 19:35 19:55 20:10 20:25 20:40 20:55 21:10 21:25 21:40 21:55 22:10 22:25 22:45 23:05 23:25 23:40 23:55 00:10 00:25 00:40 01:00 01:20 01:40 02:00 02:20 02:35 02:50 03:05 03:25 03:40 04:15 04:25 05:05 05:25")}},bands:[{from:0,to:5,mins:50},{from:5,to:6,mins:55},{from:6,to:7,mins:60},{from:7,to:14,mins:65},{from:14,to:17,mins:70},{from:17,to:20,mins:65},{from:20,to:21,mins:60},{from:21,to:22,mins:55},{from:22,to:24,mins:50}]},
  X96O:{sched:{kind:"times",byDay:{weekday:tt("06:35 07:05 07:35 08:05 08:35 09:05 09:35 10:00 10:30 11:00 11:25 11:50 12:20 12:50 13:15 13:40 14:05 14:35 15:00 15:30 15:55 16:25 16:55 17:25 17:55 18:25 18:55 19:20 19:45 20:10 20:40 21:10 21:40 22:10 22:40 23:15 23:55 00:35 01:20 02:05 02:50 03:35 04:20 05:00 05:35 06:05")}},bands:[{from:0,to:4,mins:65},{from:4,to:6,mins:70},{from:6,to:7,mins:90},{from:7,to:8,mins:105},{from:8,to:13,mins:100},{from:13,to:14,mins:105},{from:14,to:16,mins:110},{from:16,to:18,mins:120},{from:18,to:19,mins:100},{from:19,to:21,mins:85},{from:21,to:23,mins:80},{from:23,to:24,mins:70}],bandsWe:[{from:0,to:4,mins:75},{from:4,to:7,mins:80},{from:7,to:9,mins:85},{from:9,to:10,mins:90},{from:10,to:11,mins:95},{from:11,to:15,mins:100},{from:15,to:17,mins:95},{from:17,to:18,mins:90},{from:18,to:19,mins:85},{from:19,to:23,mins:80},{from:23,to:24,mins:75}]},
  X96R:{sched:{kind:"times",byDay:{weekday:tt("05:00 05:25 05:55 06:20 06:45 07:10 07:40 08:10 08:40 09:10 09:40 10:10 10:40 11:10 11:35 12:00 12:25 12:55 13:20 13:50 14:15 14:45 15:15 15:45 16:15 16:45 17:10 17:35 18:00 18:30 19:00 19:30 20:00 20:40 21:15 21:55 22:35 23:20 00:05 00:50 01:35 02:20 03:00 03:35 04:05 04:35")}},bands:[{from:0,to:5,mins:70},{from:5,to:6,mins:85},{from:6,to:7,mins:100},{from:7,to:8,mins:115},{from:8,to:9,mins:110},{from:9,to:10,mins:105},{from:10,to:18,mins:100},{from:18,to:19,mins:95},{from:19,to:20,mins:90},{from:20,to:21,mins:85},{from:21,to:23,mins:75},{from:23,to:24,mins:70}],bandsWe:[{from:0,to:4,mins:70},{from:4,to:5,mins:75},{from:5,to:6,mins:85},{from:6,to:7,mins:90},{from:7,to:8,mins:95},{from:8,to:14,mins:100},{from:14,to:15,mins:95},{from:15,to:19,mins:90},{from:19,to:20,mins:85},{from:20,to:21,mins:80},{from:21,to:22,mins:75},{from:22,to:24,mins:70}]},
  X93O:{sched:{kind:"times",byDay:{weekday:tt("04:45 05:40 06:05 06:30 06:55 07:20 07:50 08:20 08:50 09:20 09:55 10:30 11:05 11:40 12:15 12:45 13:15 13:50 14:20 14:50 15:20 15:50 16:20 16:45 17:15 17:50 18:15 18:40 19:05 19:30 19:50 20:15 20:45 21:10 21:30 21:50 22:10 22:35 23:05 23:30 00:00 00:30 01:00 01:35 02:15 02:55 03:35 04:10 05:15"),sat:tt("04:45 06:05 06:30 06:55 07:15 07:35 08:00 08:20 08:40 09:00 09:20 09:45 10:15 10:40 11:05 11:25 11:45 12:05 12:35 13:00 13:30 13:55 14:20 14:45 15:15 15:45 16:10 16:40 17:00 17:25 17:50 18:10 18:35 19:00 19:20 19:45 20:15 20:45 21:15 21:45 22:15 22:45 23:20 00:00 00:35 01:10 01:45 02:25 03:15 04:05 05:15"),sun:tt("04:45 06:05 06:30 06:55 07:15 07:35 08:00 08:20 08:40 09:00 09:20 09:45 10:15 10:40 11:05 11:25 11:45 12:05 12:35 13:00 13:30 13:55 14:20 14:45 15:15 15:45 16:10 16:40 17:00 17:25 17:50 18:10 18:35 19:00 19:20 19:45 20:15 20:45 21:15 21:45 22:15 22:45 23:20 00:00 00:35 01:10 01:45 02:25 03:15 04:05 05:15")}},bands:[{from:0,to:2,mins:60},{from:2,to:6,mins:55},{from:6,to:7,mins:70},{from:7,to:8,mins:100},{from:8,to:9,mins:90},{from:9,to:10,mins:85},{from:10,to:13,mins:80},{from:13,to:14,mins:85},{from:14,to:15,mins:90},{from:15,to:16,mins:100},{from:16,to:18,mins:90},{from:18,to:19,mins:85},{from:19,to:20,mins:75},{from:20,to:23,mins:65},{from:23,to:24,mins:60}],bandsWe:[{from:0,to:1,mins:60},{from:1,to:6,mins:55},{from:6,to:8,mins:65},{from:8,to:14,mins:75},{from:14,to:20,mins:70},{from:20,to:21,mins:75},{from:21,to:22,mins:70},{from:22,to:23,mins:65},{from:23,to:24,mins:60}]},
  X93R:{sched:{kind:"times",byDay:{weekday:tt("03:50 04:40 05:00 05:25 05:50 06:15 06:40 07:05 07:30 08:00 08:30 09:00 09:25 09:50 10:15 10:35 10:55 11:25 12:00 12:35 13:05 13:35 14:05 14:35 15:00 15:25 15:50 16:25 16:55 17:20 17:45 18:10 18:35 19:05 19:35 20:00 20:25 20:45 21:05 21:30 22:00 22:30 23:00 23:35 00:10 00:45 01:20 02:00 02:40 03:15 04:15"),sat:tt("03:50 04:50 05:15 05:45 06:10 06:40 07:05 07:25 07:45 08:05 08:25 08:45 09:10 09:35 09:55 10:15 10:35 10:55 11:20 11:45 12:15 12:40 13:05 13:30 14:00 14:30 15:00 15:30 15:50 16:15 16:40 17:00 17:25 17:50 18:15 18:40 19:10 19:40 20:10 20:40 21:10 21:40 22:20 23:00 23:40 00:20 00:55 01:35 02:10 02:45 03:20 04:15"),sun:tt("03:50 04:50 05:15 05:45 06:10 06:40 07:05 07:25 07:45 08:05 08:25 08:45 09:10 09:35 09:55 10:15 10:35 10:55 11:20 11:45 12:15 12:40 13:05 13:30 14:00 14:30 15:00 15:30 15:50 16:15 16:40 17:00 17:25 17:50 18:15 18:40 19:10 19:40 20:10 20:40 21:10 21:40 22:20 23:00 23:40 00:20 00:55 01:35 02:10 02:45 03:20 04:15")}},bands:[{from:0,to:3,mins:50},{from:3,to:5,mins:55},{from:5,to:6,mins:60},{from:6,to:7,mins:90},{from:7,to:9,mins:100},{from:9,to:10,mins:85},{from:10,to:11,mins:80},{from:11,to:15,mins:75},{from:15,to:18,mins:80},{from:18,to:19,mins:75},{from:19,to:20,mins:70},{from:20,to:21,mins:65},{from:21,to:23,mins:60},{from:23,to:24,mins:55}],bandsWe:[{from:0,to:5,mins:50},{from:5,to:9,mins:55},{from:9,to:10,mins:65},{from:10,to:11,mins:70},{from:11,to:15,mins:75},{from:15,to:18,mins:70},{from:18,to:21,mins:65},{from:21,to:23,mins:60},{from:23,to:24,mins:55}]},
};
const AIRPORTS = {
  HER: { slug:"heraklion", name:"Heraklion (HER)", city:"Crete", verified:true, title:"Heraklion Airport to town", board:"City bus · centre & port",
    options:[
      { mode:"bus", to:"Heraklion centre & port (Bus Station A)", op:"City bus (lines 6 · 12 · 10 · 11) · look for ‘ΗΡΑΚΛΕΙΟ / IRAKLIO’ on the front", checked:"Dec 2026", price:"€1.30", journey:"~20 min", freqLabel:"every ~12–15 min", hours:"05:50–00:30",
        walk:"~5 min walk", access:"Main doors → turn right, follow the road", ll:"35.335857,25.173770", startPin:true,
        // Astiko KTEL Irakleiou line 6 (Airport–Ammoudara) official timetables, weekday from 01-08-2026, Sat/Sun from 01-09-2026; lines 12/10/11 add more buses
        sched:{kind:"times",byDay:{weekday:["05:50", "06:18", "06:40", "06:58", "07:17", "07:36", "07:53", "08:11", "08:24", "08:36", "08:48", "09:00", "09:12", "09:24", "09:36", "09:48", "10:00", "10:12", "10:24", "10:36", "10:48", "11:00", "11:12", "11:24", "11:36", "11:48", "12:00", "12:12", "12:24", "12:36", "12:48", "13:00", "13:12", "13:24", "13:36", "13:48", "14:00", "14:12", "14:24", "14:36", "14:48", "15:00", "15:15", "15:30", "15:45", "16:00", "16:15", "16:30", "16:45", "17:00", "17:15", "17:30", "17:45", "18:00", "18:15", "18:30", "18:45", "19:00", "19:15", "19:30", "19:45", "20:00", "20:15", "20:30", "20:45", "21:00", "21:20", "21:40", "22:00", "22:20", "22:40", "23:00", "23:20", "23:40", "00:00", "00:30"],
          sat:["05:50", "06:28", "07:00", "07:30", "08:00", "08:15", "08:30", "08:45", "09:00", "09:15", "09:30", "09:45", "10:00", "10:15", "10:30", "10:45", "11:00", "11:15", "11:30", "11:45", "12:00", "12:15", "12:30", "12:45", "13:00", "13:15", "13:30", "13:45", "14:00", "14:15", "14:30", "14:45", "15:00", "15:15", "15:30", "15:45", "16:00", "16:15", "16:30", "16:45", "17:00", "17:15", "17:30", "17:45", "18:00", "18:15", "18:30", "18:45", "19:00", "19:15", "19:30", "19:45", "20:00", "20:15", "20:30", "20:45", "21:00", "21:20", "21:40", "22:00", "22:20", "22:40", "23:00", "23:20", "23:40", "00:00", "00:30"],
          sun:["05:55", "06:30", "07:00", "07:30", "08:00", "08:15", "08:30", "08:45", "09:00", "09:15", "09:30", "09:45", "10:00", "10:15", "10:30", "10:45", "11:00", "11:15", "11:30", "11:45", "12:00", "12:15", "12:30", "12:45", "13:00", "13:15", "13:30", "13:45", "14:00", "14:15", "14:30", "14:45", "15:00", "15:15", "15:30", "15:45", "16:00", "16:15", "16:30", "16:45", "17:00", "17:15", "17:30", "17:45", "18:00", "18:15", "18:30", "18:45", "19:00", "19:15", "19:30", "19:45", "20:00", "20:15", "20:30", "20:45", "21:00", "21:20", "21:40", "22:00", "22:20", "22:40", "23:00", "23:20", "23:40", "00:00", "00:30"]}},
        // winter: Astiko KTEL lines 6 + 12 from the airport, official sheets valid from 01-11-2026
        seasons:[{from:"11-01",to:"04-30",sched:{kind:"times",byDay:{weekday:tt("05:50 05:55 06:18 06:35 06:40 06:50 07:00 07:05 07:17 07:22 07:30 07:40 07:55 08:00 08:05 08:15 08:20 08:25 08:35 08:40 08:45 09:00 09:05 09:15 09:25 09:30 09:35 09:45 10:00 10:07 10:19 10:30 10:32 10:43 11:00 11:05 11:15 11:25 11:30 11:35 11:45 12:00 12:05 12:15 12:20 12:25 12:35 12:40 12:45 13:00 13:07 13:20 13:26 13:38 13:40 14:00 14:10 14:20 14:25 14:40 14:43 15:00 15:10 15:25 15:30 15:40 16:00 16:10 16:25 16:30 16:40 16:55 17:00 17:10 17:25 17:30 17:40 18:00 18:07 18:19 18:30 18:32 18:43 18:55 19:00 19:07 19:19 19:30 19:32 19:43 20:00 20:08 20:20 20:30 20:32 20:44 20:56 21:00 21:10 21:25 21:30 21:40 22:00 22:15 22:30 22:35 22:55 23:05 23:10 23:25 23:40 23:55 00:07 00:19 00:31"),sat:tt("05:55 06:05 06:30 06:40 07:00 07:05 07:20 07:30 07:38 08:00 08:15 08:30 08:35 09:00 09:10 09:25 09:30 09:40 10:00 10:10 10:25 10:30 10:40 11:00 11:10 11:25 11:30 11:40 12:00 12:10 12:25 12:30 12:40 13:00 13:10 13:25 13:30 13:40 14:00 14:10 14:25 14:30 14:40 15:00 15:10 15:25 15:30 15:40 16:00 16:07 16:19 16:30 16:32 16:44 16:56 17:00 17:07 17:19 17:30 17:31 17:43 18:00 18:07 18:19 18:30 18:31 18:43 19:00 19:10 19:25 19:30 19:40 20:00 20:10 20:25 20:30 20:40 20:55 21:00 21:10 21:25 21:30 21:37 22:00 22:15 22:30 22:35 22:55 23:05 23:15 23:30 23:45 00:00 00:15 00:30"),sun:tt("05:55 06:05 06:30 06:45 07:00 07:05 07:20 07:30 08:00 08:10 08:25 08:30 08:40 09:00 09:10 09:25 09:30 09:40 10:00 10:10 10:25 10:30 10:40 10:55 11:00 11:10 11:25 11:30 11:40 12:00 12:10 12:25 12:30 12:40 12:55 13:00 13:10 13:25 13:30 13:40 14:00 14:15 14:30 14:35 15:00 15:10 15:25 15:30 15:40 16:00 16:10 16:25 16:30 16:40 16:55 17:00 17:10 17:25 17:30 17:40 18:00 18:10 18:25 18:30 18:40 18:55 19:00 19:10 19:25 19:30 19:40 20:00 20:10 20:25 20:30 20:40 20:55 21:00 21:10 21:25 21:30 21:35 22:00 22:15 22:30 22:35 22:55 23:05 23:15 23:35 23:55 00:10 00:25 00:40")}}}],
        note:"€1.30 from the kiosk or the Astiko KTEL app, €2.30 from the driver — cash on board. Several lines (6, 12, 10, 11) leave the airport for the centre; take any bus showing ΗΡΑΚΛΕΙΟ. Times are from the official timetables: lines 6 and 12 in winter, line 6 in summer (12 adds more). Last bus around 00:30, no night service." },
      { mode:"taxi", to:"Heraklion centre / port — door to door", op:"Metered taxi", onDemand:true, est:true, price:"~€15–22", fareDay:"~€15", fareNight:"~€22", nightStart:0, nightEnd:5, journey:"~15 min", walk:"~1 min walk", access:"Taxi rank outside arrivals" },
    ] },
  CHQ: { slug:"chania", name:"Chania (CHQ)", city:"Crete", verified:false, title:"Chania Airport to town", board:"KTEL bus · to town",
    options:[
      { mode:"bus", to:"Chania town / KTEL station", op:"KTEL Chania bus · buy from the driver or the kiosk", est:true, price:"€2.70", journey:"~30 min", freqLabel:"every ~30 min in summer · ~11 a day in winter", hours:"05:00–23:50 (summer)",
        walk:"~3 min walk", access:"Bus waiting area outside arrivals, next to the taxi rank", ll:"35.539871,24.141803", startPin:true,
        // KTEL Chania airport timetable (summer 2026 pattern); KTEL publishes it month by month
        sched:{kind:"times",times:["05:00","07:40","08:10","08:40","09:30","10:00","10:30","11:00","12:00","13:00","13:30","14:00","14:30","15:00","15:30","16:00","16:30","17:00","17:30","18:00","18:30","19:00","19:30","20:00","20:30","21:00","21:30","22:00","22:30","23:00","23:30","23:50"]},
        // winter: KTEL Chania sheet 1–7 Jan 2027 (e-ktel.com). KTEL varies it by day/week → keep only the runs common to weekdays, as an estimate
        seasons:[{from:"11-01",to:"03-31",est:true,sched:{kind:"times",byDay:{weekday:tt("05:00 07:45 08:40 10:20 12:15 14:30 15:00 18:00 18:30 22:00 00:00"),sat:tt("05:00 07:45 08:40 10:20 12:15 14:30 15:00 16:00 18:00 18:30 00:00"),sun:tt("05:00 07:45 08:40 09:00 12:15 15:00 16:00 18:00 19:45 22:00 00:00")}}}],
        note:"KTEL changes this timetable every month, and in winter almost every day differs (about 11–13 buses, with gaps up to 3 hours), so check the posted schedule at the stop. About €2.70 from the driver or the kiosk, cash. Terminates at the KTEL station, ~10 min walk from the Old Town." },
      { mode:"taxi", to:"Chania town — door to door", op:"Metered taxi", onDemand:true, est:true, price:"~€28–38", fareDay:"~€28", fareNight:"~€38", nightStart:0, nightEnd:5, journey:"~25 min", walk:"~1 min walk", access:"Taxi rank outside arrivals" },
    ] },
  JTR: { slug:"santorini", name:"Santorini (JTR)", city:"Cyclades", verified:true, title:"Santorini Airport to Fira", board:"KTEL bus · to Fira",
    options:[
      { mode:"bus", to:"Fira (main town bus station)", op:"KTEL bus · buy from the driver", checked:"Sep 2026", price:"€2.20", journey:"~15 min", freqLabel:"hourly in summer · ~4 a day in winter", hours:"06:10–22:10 (summer)",
        walk:"~2 min walk", access:"Bus stop by the arrivals exit, opposite the taxi rank", ll:"36.402741,25.472833", startPin:true,
        // KTEL Santorini summer programme (routes page, 18/05/2026): Airport → Fira
        sched:{kind:"times",times:["06:10","07:25","08:40","09:25","10:10","11:10","12:10","13:10","14:10","15:10","16:10","17:10","18:10","19:10","20:10","21:10","22:10"]},
        // winter: KTEL Santorini PDF, updated 24-12-2026 (weekday sheets have had extra runs before: treat as minimum)
        seasons:[{from:"11-01",to:"03-31",est:true,sched:{kind:"times",times:["09:10","11:10","13:10","15:10"]}}],
        note:"Summer: hourly, last bus 22:10. Winter (Nov–Mar): only four sure buses a day, 09:10–15:10; KTEL sometimes adds weekday runs, so check the sheet at the stop. €2.20 cash to the driver. All airport buses terminate at Fira bus station; no night service, so arrange a taxi for early/late flights." },
      { mode:"taxi", to:"Fira — door to door", op:"Metered taxi · scarce in summer", onDemand:true, est:true, price:"~€25–35", fareDay:"~€25", fareNight:"~€35", nightStart:0, nightEnd:5, journey:"~20 min", walk:"~1 min walk", access:"Taxi rank outside arrivals — queues in summer" },
    ] },

  RHO: { slug:"rhodes", name:"Rhodes (RHO)", city:"Dodecanese", verified:false, title:"Rhodes Airport to Rhodes Town", board:"RODA bus · to Rhodes Town",
    options:[
      { mode:"bus", to:"Rhodes Town (Averof St · New Market)", op:"RODA bus · Airport → Rhodes", est:true, price:"€3", journey:"~40 min", freqLabel:"every ~30 min", hours:"06:50–00:45 (summer)",
        walk:"~2 min walk", access:"Bus stop between the old and new terminals", ll:"36.402210,28.091290", startPin:true,
        // RODA winter 2026/27 by day (rhodesoldtown.gr, read 30 Dec 2026; default) + summer 2026 (06/07–10/09)
        sched:{kind:"times",byDay:{weekday:tt("06:50 08:05 08:25 08:45 09:15 09:45 10:15 10:45 11:15 11:45 12:30 12:45 13:15 13:45 14:20 14:45 15:15 15:45 16:15 16:30 16:45 17:15 17:45 17:55 18:15 18:45 19:15 19:45 20:15 20:45 21:15 21:45 22:15 22:45 23:00 23:15 23:45"),sat:tt("05:45 06:50 07:20 07:45 08:15 09:00 09:15 09:45 10:15 10:45 11:15 11:45 12:25 12:45 13:15 13:45 14:15 14:45 15:15 15:55 16:15 16:45 17:15 17:45 18:15 18:45 19:15 19:45 20:15 20:45 21:15 21:45 22:15 22:45 23:15 23:45 00:15 00:45"),sun:tt("05:45 07:10 07:45 08:15 08:45 09:15 09:25 09:45 10:15 10:30 10:45 11:15 11:30 11:45 12:15 12:45 13:15 13:45 14:15 14:30 15:15 16:15 16:30 16:45 17:15 17:45 18:15 18:45 19:15 19:45 20:15 20:45 21:15 21:45 22:15 22:45 23:15 23:45")}},
        seasons:[{from:"05-01",to:"10-15",sched:{kind:"times",byDay:{
          weekday:["06:50","08:05","08:15","08:45","09:15","09:45","10:15","10:45","11:15","11:45","12:30","12:45","13:15","13:45","14:20","14:45","15:15","16:15","16:30","16:45","17:15","17:45","17:55","18:15","18:45","19:15","19:45","20:15","20:45","21:15","21:30","21:45","22:15","22:45","23:00","23:15","23:45","00:15","00:45"],
          sat:["05:45","07:20","07:45","08:15","09:00","09:15","09:45","10:15","10:30","10:45","11:15","11:30","11:45","12:30","12:45","13:00","13:15","13:45","14:15","14:45","15:15","16:00","16:15","16:25","16:45","17:15","17:45","18:15","18:45","19:00","19:15","19:45","20:15","20:45","21:15","21:45","22:45","23:15","23:45","00:15","00:45"],
          sun:["05:45","07:10","08:15","08:45","09:15","09:25","09:45","10:15","10:30","10:45","11:15","11:30","11:45","12:15","12:45","13:15","13:45","14:15","14:30","15:15","16:15","16:30","16:45","17:15","17:45","18:15","18:30","18:45","19:15","19:45","20:15","20:45","21:45","22:15","22:45","22:55","23:15","23:45","00:15","00:45"]}}}],
        note:"€3 from the driver (cash — buying on board is the norm at the airport). Summer 2026 timetable shown May–mid Oct, winter 2026/27 otherwise; RODA changes times without notice, so check the display at the stop. Terminates at the RODA West Side terminal on Averof St by the New Market — ~5 min walk to the Old Town." },
      { mode:"taxi", to:"Rhodes Town — door to door", op:"Metered taxi", onDemand:true, est:true, price:"~€25–35", fareDay:"~€25", fareNight:"~€35", nightStart:0, nightEnd:5, journey:"~25 min", walk:"~1 min walk", access:"Taxi rank outside arrivals" },
    ] },
  SKG: { slug:"thessaloniki", name:"Thessaloniki (SKG)", city:"Macedonia", verified:false, title:"Thessaloniki Airport to the city centre", board:"Bus 01X · to the centre",
    options:[
      { mode:"bus", to:"City centre (Aristotelous · White Tower)", op:"OASTH bus 01X · 01N overnight", est:true, price:"€2", journey:"~40 min", freqLabel:"every ~20–25 min · ~30 min overnight", hours:"24 hours",
        walk:"~2 min walk", access:"Arrivals level, in front of Exit 4 (Terminal 1)", ll:"40.524062,22.976999", startPin:true,
        sched:{kind:"windows",windows:[{start:"06:10",end:"22:40",every:22},{start:"23:10",end:"05:55",every:30}]},
        note:"€2 airport fare, official (the €2.50 day pass is not valid on it). No paper tickets since Jan 2026: buy at the OSETH booth or machines at arrivals, in the OSETH app, or on board by card/contactless only — no cash on the bus. 01X also stops at the New Railway Station & KTEL Makedonia; 01N is the slower overnight stopping service." },
      { mode:"bus", to:"City centre via Metro (Nea Elvetia)", op:"Bus 02X to Nea Elvetia Metro, then Metro to Venizelou", est:true, price:"€2.60", journey:"~30 min", freqLabel:"02X frequent · metro every 3–8 min", hours:"~05:55–00:00",
        walk:"~2 min walk", access:"Arrivals level, in front of Exit 4 (Terminal 1)", ll:"40.524062,22.976999", startPin:true,
        sched:{kind:"windows",windows:[{start:"05:55",end:"00:00",every:20}]},
        note:"Bus 02X (€2, ~8 min) to Nea Elvetia metro station, then the Metro (€0.60, ~12 min, every 3–8 min) to Venizelou/Agia Sofia in the centre. Two separate tickets — no combined fare. Avoids road traffic; 02X frequency is an estimate. A new 03X to Mikra metro station started Aug 2026." },
      { mode:"taxi", to:"City centre (door to door)", op:"Official flat fare", onDemand:true, checked:"Sep 2026", official:true, price:"€28–38", fareDay:"€28", fareNight:"€38", nightStart:0, nightEnd:5, journey:"~35 min", walk:"~1 min walk", access:"Taxi rank outside arrivals", apps:["freenow","uber","bolt"],
        note:"Flat fare €28 daytime · €38 night (00:00–05:00) to the city centre (raised Sep 2026)." },
    ] },
  ATH: { slug:"athens", name:"Athens (ATH)", city:"Attica", verified:true, title:"Athens Airport to the city centre", board:"Metro · X95 · Rail · Taxi",
    routes:{
      metro:{mode:"metro",name:"Metro M3",checked:"Dec 2026",price:"€9",journey:"~40 min",walk:"~6 min walk",
        journeyByDestination:{centre:40,mon:42,acro:52,pir:61}, accessShort:"Trains", saver:"Return ticket €16 · reduced fare €4.50",
        sched:{kind:"range",first:"06:10",last:"23:34",every:36}, payment:"💳 Card accepted · tap at gate"},
      x95:{mode:"bus",name:"Bus X95",price:"€5.50",journey:"~70 min",walk:"~3 min walk",accessShort:"Exit 5",route:"x95",exact:true,checked:"Dec 2026", saver:"Reduced fare €2.70",
        journeyBands:OASA.X95O.bands, sched:OASA.X95O.sched, payment:"💳 Card accepted · tap onboard"},
      rail:{mode:"rail",name:"Suburban Rail",checked:"Dec 2026",price:"€9",journey:"~45 min",walk:"~6 min walk",accessShort:"Trains", saver:"Return ticket €16 · reduced fare €4.50",
        // Hellenic Train: Airport → Athens (Larissa) hourly at :32, 05:32–23:32 (timetable from 22 Nov 2025, :32 re-checked 30 Dec 2026). Ano Liosia trains don't call at Larissa.
        sched:{kind:"range",first:"05:32",last:"23:32",every:60}, payment:"💳 Ticket/card · tap at gate"},
      x96:{mode:"bus",name:"Bus X96",price:"€5.50",journey:"~100 min",walk:"~3 min walk",accessShort:"Exit 2–3",route:"x96",exact:true,checked:"Dec 2026", saver:"Reduced fare €2.70",
        journeyBands:OASA.X96O.bands, journeyBandsWe:OASA.X96O.bandsWe, sched:OASA.X96O.sched, payment:"💳 Card accepted · tap onboard"},
      rafina:{mode:"bus",name:"KTEL Rafina",price:"€3",journey:"~40 min",walk:"~3 min walk",access:"Arrivals level, between Exits 2–3, outer lane opposite Sofitel",accessShort:"Exits 2–3",ll:"37.93728569247656,23.947505303800178",est:true,
        journeyBands:[{from:0,to:6,mins:30},{from:6,to:10,mins:45},{from:10,to:16,mins:40},{from:16,to:20,mins:50},{from:20,to:24,mins:35}],
        sched:{kind:"range",first:"05:00",last:"22:00",every:45}, payment:"💳 Card accepted · tap onboard"},
      x93:{mode:"bus",name:"Bus X93",price:"€5.50",journey:"~80 min",walk:"~3 min walk",accessShort:"Exit 2–3",route:"x93",exact:true,checked:"Dec 2026", saver:"Reduced fare €2.70",
        journeyBands:OASA.X93O.bands, journeyBandsWe:OASA.X93O.bandsWe, sched:OASA.X93O.sched, payment:"💳 Card accepted · tap onboard"},
      taxi:{mode:"taxi",name:"Taxi",checked:"Sep 2026",official:true,price:"€50–65",fareDay:"€50",fareNight:"€65",nightStart:0,nightEnd:5,journey:"~40 min",walk:"~2 min walk",accessShort:"Exit 3",onDemand:true, payment:"💳 Card accepted", apps:["freenow","uber","bolt"]},
      // outside the centre the flat fare does not apply: metered, estimates
      taxiPir:{mode:"taxi",name:"Taxi",est:true,price:"~€60–75",fareDay:"~€60",fareNight:"~€75",nightStart:0,nightEnd:5,journey:"~55 min",walk:"~2 min walk",accessShort:"Exit 3",onDemand:true, payment:"💳 Card accepted", apps:["freenow","uber","bolt"]},
      taxiRaf:{mode:"taxi",name:"Taxi",est:true,price:"~€40–50",fareDay:"~€40",fareNight:"~€50",nightStart:0,nightEnd:5,journey:"~30 min",walk:"~2 min walk",accessShort:"Exit 3",onDemand:true, payment:"💳 Card accepted", apps:["freenow","uber","bolt"]},
      taxiKtel:{mode:"taxi",name:"Taxi",est:true,price:"~€45–60",fareDay:"~€45",fareNight:"~€60",nightStart:0,nightEnd:5,journey:"~45 min",walk:"~2 min walk",accessShort:"Exit 3",onDemand:true, payment:"💳 Card accepted", apps:["freenow","uber","bolt"]},
    },
    tickets:"€16 €4.50 €2.70 €20",
    /* City → airport ("when must I leave"). Sources: STASY L3 first/last table + 36' airport frequency;
       Hellenic Train Piraeus–Athens–Airport PDF (May 2026); OASA airport-express page (24h, journey estimates,
       stops). Express buses: exact departures, const OASA above. */
    reverse:{
      origins:[
        {id:"syn",label:"Syntagma",routes:[
          {k:"metro",name:"Metro M3",short:"M3",stops:"m3_syn",to:"Syntagma → Airport",price:"€9",journey:"~42 min",checked:"Sep 2026",payment:"💳 Card accepted · tap at gate",walkIn:5,gateWalk:6,
            ll:"37.975553,23.735253",startPin:true,stop:"M3 platform towards Airport (direction Doukissis Plakentias)",gate:"From the airport station up the walkway to Departures, ~6 min",
            sched:{kind:"range",first:"05:53",last:"23:18",every:36},
            note:"Only every other train continues to the airport — check the destination board says ΑΕΡΟΔΡΟΜΙΟ / AIRPORT. First airport train 05:53 (arrives 06:35), last 23:18 (arrives 23:58). €9 airport ticket, tap at the gate."},
          {k:"bus",name:"Bus X95",short:"X95",stops:"x95",live:"x95",to:"Syntagma → Airport",price:"€5.50",journey:"~65 min",exact:true,checked:"Dec 2026",payment:"💳 Card accepted · tap onboard",walkIn:3,gateWalk:2,
            journeyBands:OASA.X95R.bands,
            ll:"37.974590,23.734840",startPin:true,stop:"X95 terminus on Othonos St, south side of Syntagma Square (moves to Amalias Ave on event days)",gate:"Drops you at the Departures level, ~2 min",
            sched:OASA.X95R.sched,
            note:"Runs 24 hours. Departures from OASA's official timetable. Tap a contactless card on the blue validator once on boarding; no tickets sold by the driver."},
          {k:"taxi",name:"Taxi",to:"door to door",price:"€50–65",fareDay:"€50",fareNight:"€65",nightStart:0,nightEnd:5,journey:"~40 min",checked:"Aug 2026",official:true,walkIn:0,gateWalk:1,apps:["freenow","uber","bolt"],
            note:"Official flat fare from the centre: €50 by day, €65 between 00:00 and 05:00 — counted from when you get in."}
        ]},
        {id:"mon",label:"Monastiráki",routes:[
          {k:"metro",name:"Metro M3",short:"M3",stops:"m3_mon",to:"Monastiraki → Airport",price:"€9",journey:"~44 min",checked:"Sep 2026",payment:"💳 Card accepted · tap at gate",walkIn:5,gateWalk:6,
            ll:"37.976150,23.725670",startPin:true,stop:"M3 platform towards Airport",gate:"From the airport station up the walkway to Departures, ~6 min",
            sched:{kind:"range",first:"05:51",last:"23:15",every:36},
            note:"Only every other train continues to the airport — check the board says ΑΕΡΟΔΡΟΜΙΟ / AIRPORT. First airport train 05:51, last 23:15. €9 airport ticket."},
          {k:"bus",name:"Bus X95",short:"X95",stops:"x95",live:"x95",to:"Syntagma → Airport",price:"€5.50",journey:"~65 min",exact:true,checked:"Dec 2026",payment:"💳 Card accepted · tap onboard",walkIn:10,gateWalk:2,
            journeyBands:OASA.X95R.bands,
            ll:"37.974590,23.734840",startPin:true,stop:"~10 min walk to the X95 terminus on Othonos St at Syntagma",gate:"Drops you at the Departures level, ~2 min",
            sched:OASA.X95R.sched,
            note:"Runs 24 hours from Syntagma (~10 min walk). Contactless card on board, €5.50."},
          {k:"taxi",name:"Taxi",to:"door to door",price:"€50–65",fareDay:"€50",fareNight:"€65",nightStart:0,nightEnd:5,journey:"~42 min",checked:"Aug 2026",official:true,walkIn:0,gateWalk:1,apps:["freenow","uber","bolt"],
            note:"Official flat fare from the centre: €50 by day, €65 between 00:00 and 05:00."}
        ]},
        {id:"pir",label:"Piraeus",routes:[
          {k:"bus",name:"Bus X96",short:"X96",stops:"x96",live:"x96",to:"Piraeus → Airport",price:"€5.50",journey:"~100 min",exact:true,checked:"Dec 2026",payment:"💳 Card accepted · tap onboard",walkIn:3,gateWalk:2,
            journeyBands:OASA.X96R.bands, journeyBandsWe:OASA.X96R.bandsWe,
            ll:"37.942660,23.623490",startPin:true,stop:"By day from Akti Vasileiadi (Ministry of Shipping, Drapetsona end of the port); 20:40–04:35 from Karaiskaki Square",gate:"Drops you at the Departures level, ~2 min",
            sched:OASA.X96R.sched,
            note:"Runs 24 hours. Departures from OASA's official timetable. Contactless card on board, €5.50."},
          {k:"metro",name:"Metro M3",short:"M3",to:"Piraeus → Airport (M3 direct)",price:"€9",journey:"~62 min",est:true,payment:"💳 Card accepted · tap at gate",walkIn:5,gateWalk:6,
            ll:"37.948093,23.642798",startPin:true,stop:"M3 platform at Piraeus station, towards Airport — the train must say ΑΕΡΟΔΡΟΜΙΟ / AIRPORT",gate:"From the airport station up the walkway to Departures, ~6 min",
            sched:{kind:"range",first:"05:32",last:"22:56",every:36},
            note:"Every other M3 train from Piraeus runs through to the airport — no change. Times are estimated from the Monastiraki airport timetable (~19 min earlier). One €9 airport ticket."},
          {k:"taxi",name:"Taxi",to:"door to door",price:"~€60–75",fareDay:"~€60",fareNight:"~€75",nightStart:0,nightEnd:5,journey:"~55 min",est:true,walkIn:0,gateWalk:1,apps:["freenow","uber","bolt"],
            note:"Metered from Piraeus — the €50/€65 flat fare applies only to the centre. Estimate."}
        ]},
        {id:"lar",label:"Larissa station",routes:[
          {k:"rail",name:"Suburban Rail",short:"Proastiakos",stops:"rail_lar",to:"Athens (Larissa) → Airport",price:"€9",journey:"~45 min",checked:"Sep 2026",payment:"💳 Ticket/card · tap at gate",walkIn:5,gateWalk:6,
            ll:"37.992200,23.721100",startPin:true,stop:"Proastiakos platform towards Airport (Hellenic Train)",gate:"From the airport station up the walkway to Departures, ~6 min",
            sched:{kind:"times",byDay:{weekday:["04:13","04:36","04:54","05:19","06:04","07:04","08:04","09:04","10:04","11:04","12:04","13:04","14:04","15:04","16:04","17:04","18:04","19:04","20:04","21:04","22:04"],
              sat:["04:13","04:36","04:54","06:04","07:04","08:04","09:04","10:04","11:04","12:04","13:04","14:04","15:04","16:04","17:04","18:04","19:04","20:04","21:04","22:04"],
              sun:["04:13","04:36","04:54","06:04","07:04","08:04","09:04","10:04","11:04","12:04","13:04","14:04","15:04","16:04","17:04","18:04","19:04","20:04","21:04","22:04"]}},
            note:"Hourly at :04 from 06:04 to 22:04, plus early trains 04:13, 04:36, 04:54 (and 05:19 on weekdays) — the only rail option before the first metro. 45 min to the airport. Same €9 airport ticket as the metro."},
          {k:"metro",name:"Metro M2 → M3",short:"M2 → M3",to:"Larissa → Syntagma → Airport",price:"€9",journey:"~50 min",est:true,payment:"💳 Card accepted · tap at gate",walkIn:4,gateWalk:6,
            ll:"37.992000,23.720800",startPin:true,stop:"M2 (red) four stops to Syntagma, change to M3 — allow ~8 min",gate:"From the airport station up the walkway to Departures, ~6 min",
            sched:{kind:"range",first:"05:45",last:"23:10",every:36},
            note:"Times shown are the airport train leaving Syntagma minus ~8 min for the M2 leg."},
          {k:"taxi",name:"Taxi",to:"door to door",price:"€50–65",fareDay:"€50",fareNight:"€65",nightStart:0,nightEnd:5,journey:"~40 min",checked:"Aug 2026",official:true,walkIn:0,gateWalk:1,apps:["freenow","uber","bolt"],
            note:"Official flat fare from the centre: €50 by day, €65 between 00:00 and 05:00."}
        ]},
        {id:"kif",label:"Kifisos coaches",routes:[
          {k:"bus",name:"Bus X93",short:"X93",stops:"x93",live:"x93",to:"Kifisos coach station → Airport",price:"€5.50",journey:"~75 min",exact:true,checked:"Dec 2026",payment:"💳 Card accepted · tap onboard",walkIn:2,gateWalk:2,
            journeyBands:OASA.X93R.bands, journeyBandsWe:OASA.X93R.bandsWe,
            ll:"37.995800,23.696100",startPin:true,stop:"Terminus inside the KTEL Kifisou station (line 052 departure point); also calls at Liossion station",gate:"Drops you at the Departures level, ~2 min",
            sched:OASA.X93R.sched,
            note:"Runs 24 hours. Departures from OASA's official timetable. Contactless card on board, €5.50."},
          {k:"taxi",name:"Taxi",to:"door to door",price:"~€45–60",fareDay:"~€45",fareNight:"~€60",nightStart:0,nightEnd:5,journey:"~45 min",est:true,walkIn:0,gateWalk:1,apps:["freenow","uber","bolt"],
            note:"Metered from Kifisos — the flat fare applies only to the centre. Estimate."}
        ]},
      ],
    },
    destinations:[
      {id:"centre",pin:"37.97555,23.73525",label:"City centre",title:"City centre",routes:[
        {k:"metro",to:"Syntagma — direct",best:true,geo:["m3_syn"]},{k:"x95",to:"Syntagma — direct",geo:["x95"]},{k:"rail",to:"Athens Central (Larissa)",alt:true,geo:["rail_lar"],how:"Larissa station is on the <b>red line (M2)</b>, 4 stops from Syntagma — best if you're heading to the rail station itself"},{k:"taxi",to:"door to door"}]},
      {id:"mon",pin:"37.97615,23.72567",label:"Monastiráki",title:"Monastiráki / Pláka",routes:[
        {k:"metro",to:"Monastiraki — direct (M3)",best:true,geo:["m3_mon"]},{k:"x95",to:"Syntagma, then ~8 min walk",jd:"centre",walkAfter:8,geo:["x95","walk"]},{k:"taxi",to:"door to door"}]},
      {id:"acro",pin:"37.97150,23.72660",label:"Acropolis",title:"Acropolis",routes:[
        {k:"metro",to:"Acropoli station",how:"M3 to <b>Syntagma</b> → change to the <b>red line (M2)</b>, 1 stop",best:true,geo:["m3_syn","m2_akr"]},
        {k:"metro",to:"Monastiraki, then ~10 min walk",how:"M3 <b>direct</b>, then walk up",jd:"mon",walkAfter:10,geo:["m3_mon","walk"]},{k:"x95",to:"Syntagma, then ~15 min walk",jd:"centre",walkAfter:15,geo:["x95","walk"]},{k:"taxi",to:"door to door"}]},
      {id:"pir",pin:"37.94266,23.62349",label:"Piraeus port",title:"Piraeus port",routes:[
        {k:"x96",to:"Piraeus port — direct",best:true,note:"By day it ends at the Drapetsona side (gate E1); buses leaving the airport 18:25–03:35 end at Karaiskaki Square, by the metro. Gates: E1 Dodecanese · E2–E3 Crete · E6–E10 Cyclades.",geo:["x96"]},
        {k:"metro",to:"Piraeus",how:"M3 <b>direct</b> — airport trains run through to Piraeus, no change",note:"Stay on: the blue line continues past Monastiraki to Piraeus (the station is by gate E5). If the screen says ΑΙΓΑΛΕΩ, change there to the next M3 train.",geo:["m3_pir"]},{k:"taxiPir",to:"door to door",note:"Metered — the €50/€65 flat fare applies only to the centre. Estimate."}]},
      {id:"raf",pin:"38.02220,24.00940",label:"Rafina port",title:"Rafina port",routes:[
        {k:"rafina",to:"Rafina port — direct",best:true,note:"Ferries to Andros, Tinos, Mykonos, Evia · from Exits 2–3"},{k:"taxiRaf",to:"door to door",note:"Metered — the €50/€65 flat fare applies only to the centre. Estimate."}]},
      {id:"ktel",pin:"37.99766,23.69920",label:"Coaches",title:"Mainland coaches (KTEL)",routes:[
        {k:"x93",to:"Kifisós / Liossíon — direct",best:true,note:"KTEL coaches to the rest of Greece",geo:["x93"]},{k:"taxiKtel",to:"door to door",note:"Metered — the €50/€65 flat fare applies only to the centre. Estimate."}]},
    ],
    options:[
      { mode:"metro", to:"Syntagma / city centre", op:"Metro Line 3 (blue) · direct from airport", price:"€9", journey:"~40 min", freqLabel:"every 36 min", hours:"06:10–23:34",
        walk:"~6 min walk", access:"Up to Departures level, across the walkway — follow ‘Trains’", ll:"37.936916659098664,23.94463092649655",
        sched:{kind:"range",first:"06:10",last:"23:34",every:36}, payment:"💳 Card accepted · tap at gate", tags:["💳 Card accepted · tap at gate"], note:"€9 flat airport fare (not the standard €1.20 ticket). Airport trains run every 36 min, daily. Last airport departure is around 23:34." },
      { mode:"bus", to:"Syntagma", op:"Express bus X95 · runs 24 hours", route:"x95", exact:true, price:"€5.50", journey:"~70 min", freqLabel:"every ~15 min · ~20–40 overnight", hours:"24 hours",
        walk:"~3 min walk", access:"Arrivals level, outside Exit 5", ll:"37.93728569247656,23.947505303800178", tags:["💳 Tap contactless onboard"],
        sched:OASA.X95O.sched, note:"Cheapest and never closes, but slow in traffic." },
      { mode:"rail", to:"Athens Central (Larissa Station)", op:"Suburban Railway (Proastiakós)", price:"€9", journey:"~45 min", freqLabel:"hourly at :32", hours:"05:32–23:32",
        walk:"~6 min walk", access:"Up to Departures level, across the walkway — follow ‘Trains’", ll:"37.936916659098664,23.94463092649655",
        sched:{kind:"range",first:"05:32",last:"23:32",every:60}, tags:["💳 Tap contactless at the gate"], note:"Fewer trains than the metro — best if you're heading to the central rail station." },
      { mode:"taxi", to:"City centre (door to door)", op:"Official flat fare", onDemand:true, price:"€50–65", journey:"~40 min", freqLabel:"on demand", hours:"24 hours",
        walk:"~2 min walk", access:"Arrivals level, outside Exit 3 (taxi rank)", tags:["💳 Card accepted"],
        noapp:"No app needed — walk to the rank and take one.", apps:["freenow","uber","bolt"],
        note:"Flat fare €50 daytime (05:00–24:00) · €65 night (00:00–05:00) to the city centre (raised Sep 2026)." },
    ] },
};
const ORDER = ["ATH","SKG","HER","CHQ","JTR","RHO"];
const LIVE = {};
/* Live feed = INBOUND buses reaching the airport stop (OASA only reports those there); they depart after a short turnaround. Keys match `route:` on options/routes. */
const LIVE_LINES = ["x95","x96","x93","x97"];

const ACCESS_TRANSLATIONS = {"Trains":"Τρένα","Exit 5":"Έξοδος 5","Exits 2–3":"Έξοδοι 2–3","Exit 2–3":"Έξοδοι 2–3","Exit 3":"Έξοδος 3"};
const I18N = {
  el: {
    "Greece · airport → city":"Ελλάδα · αεροδρόμιο → πόλη",
    "You made it.":"Έφτασες.", "Now get out.":"Τώρα φύγαμε.",
    "Find your airport.":"Βρες το αεροδρόμιό σου.",
    "Get the next useful option into town — with the fare, time and where to walk.":"Δες την επόμενη χρήσιμη επιλογή προς την πόλη — με τιμή, χρόνο και σημείο επιβίβασης.",
    "Where did you land?":"Πού προσγειώθηκες;", "LIVE WHERE AVAILABLE":"ΖΩΝΤΑΝΑ ΟΠΟΥ ΥΠΑΡΧΟΥΝ",
    "What happens next":"Τι ακολουθεί", "Pick an airport.":"Διάλεξε αεροδρόμιο.",
    "The airport page puts the fastest option first, then gives you alternatives, fares, journey times and the exact walk from arrivals.":"Η σελίδα του αεροδρομίου βάζει πρώτη τη γρηγορότερη επιλογή και μετά δείχνει εναλλακτικές, τιμές, χρόνους και ακριβή διαδρομή με τα πόδια από τις αφίξεις.",
    "Fastest option first. Then alternatives, fares, journey times and where to walk from arrivals.":"Πρώτα η γρηγορότερη επιλογή. Μετά εναλλακτικές, τιμές, χρόνοι και σημείο περπατήματος από τις αφίξεις.",
    "Data status":"Κατάσταση δεδομένων", "means an actual departure feed.":"σημαίνει πραγματική ροή αναχωρήσεων.",
    "Timetable and estimated times are labelled separately.":"Τα προγραμματισμένα και τα εκτιμώμενα δρομολόγια επισημαίνονται ξεχωριστά.",
    "PUBLIC TRANSPORT FIRST · TAXI FACTS TOO · NO BOOKING UPSELL":"ΠΡΩΤΑ ΔΗΜΟΣΙΑ ΣΥΓΚΟΙΝΩΝΙΑ · ΚΑΙ ΠΛΗΡΟΦΟΡΙΕΣ ΤΑΞΙ · ΧΩΡΙΣ ΠΡΟΩΘΗΣΗ ΚΡΑΤΗΣΗΣ",
    "Public transport first — taxi facts too, no booking upsell.":"Πρώτα δημόσια συγκοινωνία — και πληροφορίες ταξί, χωρίς προώθηση κράτησης.",
    "Prototype":"Πρωτότυπο", "all airports":"όλα τα αεροδρόμια", "Where are you headed?":"Πού κατευθύνεσαι;",
    "ASAP":"ΤΩΡΑ", "SET TIME":"ΟΡΙΣΕ ΩΡΑ", "WHEN?":"ΠΟΤΕ;",
    "See the next departures and fastest option from this time.":"Δες τις επόμενες αναχωρήσεις και τη γρηγορότερη επιλογή από αυτή την ώρα.",
    "Fixed start time — departures are calculated from the selected moment.":"Σταθερή ώρα έναρξης — οι αναχωρήσεις υπολογίζονται από την επιλεγμένη στιγμή.",
    "FASTEST":"ΓΡΗΓΟΡΟΤΕΡΟ", "LIVE":"ΖΩΝΤΑΝΑ", "Departs":"Αναχωρεί", "Availability":"Διαθεσιμότητα",
    "service closed now":"η υπηρεσία δεν λειτουργεί τώρα", "service closed":"η υπηρεσία δεν λειτουργεί", "departing now":"αναχωρεί τώρα", "now":"τώρα",
    "on demand":"κατόπιν ζήτησης", "Now":"Τώρα", "then":"μετά", "24 hours":"24 ώρες", "24h":"24ωρο",
    "No app needed — walk to the rank and take one.":"Δεν χρειάζεται εφαρμογή — πήγαινε στην πιάτσα και πάρε ένα.",
    "Also on app:":"Επίσης στην εφαρμογή:", "Apps available:":"Διαθέσιμες εφαρμογές:", "Card accepted · tap onboard":"Δέχεται κάρτα · ανέπαφα μέσα στο λεωφορείο", "Card accepted · tap at gate":"Δέχεται κάρτα · ανέπαφα στην πύλη", "Ticket/card · tap at gate":"Εισιτήριο/κάρτα · ανέπαφα στην πύλη", "TAXI · DOOR TO DOOR":"ΤΑΞΙ · ΠΟΡΤΑ-ΠΟΡΤΑ",
    "WALK TO DEPARTURE":"ΠΕΡΠΑΤΗΣΕ ΩΣ ΤΗΝ ΑΝΑΧΩΡΗΣΗ", "Departure point":"Σημείο αναχώρησης", "Airport arrivals":"Αφίξεις αεροδρομίου",
    "Follow airport signs to the departure point":"Ακολούθησε τις πινακίδες του αεροδρομίου προς το σημείο αναχώρησης",
    "OPEN WALKING DIRECTIONS ↗":"ΑΝΟΙΓΜΑ ΟΔΗΓΙΩΝ ΠΕΖΗ ↗", "Show walking directions":"Εμφάνιση οδηγιών πεζή", "Close":"Κλείσιμο", "DIRECTIONS":"ΟΔΗΓΙΕΣ", "VIEW TIMETABLE →":"ΠΡΟΓΡΑΜΜΑ →",
    "LIVE WHERE AVAILABLE":"ΖΩΝΤΑΝΑ ΟΠΟΥ ΥΠΑΡΧΟΥΝ", "NO SERVICE":"ΧΩΡΙΣ ΔΡΟΜΟΛΟΓΙΟ",
    "city centre":"κέντρο πόλης", "City centre":"Κέντρο πόλης", "Monastiráki":"Μοναστηράκι", "Monastiráki / Pláka":"Μοναστηράκι / Πλάκα",
    "Acropolis":"Ακρόπολη", "Piraeus port":"Λιμάνι Πειραιά", "Rafina port":"Λιμάνι Ραφήνας", "Coaches":"ΚΤΕΛ", "Mainland coaches (KTEL)":"ΚΤΕΛ προς ηπειρωτική Ελλάδα",
    "Syntagma / city centre":"Σύνταγμα / κέντρο πόλης", "Syntagma — direct":"Σύνταγμα — απευθείας", "Syntagma":"Σύνταγμα",
    "Monastiraki — direct (M3)":"Μοναστηράκι — απευθείας (Μ3)", "Acropoli station":"Σταθμός Ακρόπολη", "Piraeus port — direct":"Λιμάνι Πειραιά — απευθείας", "Rafina port — direct":"Λιμάνι Ραφήνας — απευθείας", "Kifisós / Liossíon — direct":"Κηφισός / Λιοσίων — απευθείας",
    "door to door":"πόρτα-πόρτα", "City centre (door to door)":"Κέντρο πόλης (πόρτα-πόρτα)", "Official flat fare":"Επίσημη σταθερή χρέωση",
    "Metro M3":"Μετρό Μ3", "Bus X95":"Λεωφορείο X95", "Suburban Rail":"Προαστιακός", "Bus X96":"Λεωφορείο X96", "KTEL Rafina":"ΚΤΕΛ Ραφήνας", "Bus X93":"Λεωφορείο X93", "Taxi":"Ταξί",
    "Metro Line 3 (blue) · direct from airport":"Γραμμή Μετρό 3 (μπλε) · απευθείας από το αεροδρόμιο", "Express bus X95 · runs 24 hours":"Express λεωφορείο X95 · 24ωρο", "Suburban Railway (Proastiakós)":"Προαστιακός Σιδηρόδρομος",
    "Arrivals level, outside Exit 5":"Επίπεδο αφίξεων, έξω από την Έξοδο 5", "Arrivals level, outside Exit 3 (taxi rank)":"Επίπεδο αφίξεων, έξω από την Έξοδο 3 (πιάτσα ταξί)",
    "Bus stop outside arrivals":"Στάση λεωφορείου έξω από τις αφίξεις", "Bus waiting area outside arrivals":"Χώρος αναμονής λεωφορείων έξω από τις αφίξεις", "Bus stop by the arrivals exit":"Στάση λεωφορείου δίπλα στην έξοδο αφίξεων",
    "Main doors → turn right, follow the road":"Κύριες πόρτες → στρίψε δεξιά και ακολούθησε τον δρόμο", "Up to Departures level, across the walkway — follow ‘Trains’":"Ανέβα στο επίπεδο Αναχωρήσεων, από τη γέφυρα — ακολούθησε τις πινακίδες «Trains»",
    "every ~10–15 min":"κάθε ~10–15 λεπτά", "sparse — ~8–10 buses/day":"αραιά — ~8–10 λεωφορεία/ημέρα", "hourly in summer · ~3h in winter":"ανά ώρα το καλοκαίρι · ~3 ώρες τον χειμώνα", "every ~25 min · 30 min overnight":"κάθε ~25 λεπτά · 30 λεπτά τη νύχτα", "every ~30 min":"περίπου κάθε 30 λεπτά", "roughly every 30 min":"περίπου κάθε 30 λεπτά", "every ~20 min · hourly overnight":"κάθε ~20 λεπτά · ανά ώρα τη νύχτα",
    "~5 min walk":"~5 λεπτά με τα πόδια", "~3 min walk":"~3 λεπτά με τα πόδια", "~2 min walk":"~2 λεπτά με τα πόδια", "~6 min walk":"~6 λεπτά με τα πόδια",
    "~20 min":"~20 λεπτά", "~30 min":"~30 λεπτά", "~40 min":"~40 λεπτά", "~45 min":"~45 λεπτά", "~50 min":"~50 λεπτά", "~40–50 min":"~40–50 λεπτά", "60–75 min":"60–75 λεπτά",
    "City bus · centre & port":"Αστικό λεωφορείο · κέντρο & λιμάνι", "KTEL bus · to town":"ΚΤΕΛ · προς πόλη", "KTEL bus · to Fira":"ΚΤΕΛ · προς Φηρά", "Bus 01X · to the centre":"Λεωφορείο 01Χ · προς κέντρο", "City bus · look for ‘ΗΡΑΚΛΕΙΟ / IRAKLIO’ on the front":"Αστικό λεωφορείο · αναζήτησε «ΗΡΑΚΛΕΙΟ / IRAKLIO» στην μπροστινή πλευρά", "KTEL Chania bus · buy from the driver":"ΚΤΕΛ Χανίων · αγορά εισιτηρίου από τον οδηγό", "KTEL bus · buy from the driver":"ΚΤΕΛ · αγορά εισιτηρίου από τον οδηγό", "OASTH bus 01X · 01N overnight":"ΟΑΣΘ λεωφορείο 01Χ · 01Ν νυχτερινό",
    "Heraklion centre & port (Bus Station A)":"Κέντρο Ηρακλείου & λιμάνι (Σταθμός Λεωφορείων Α)", "Chania town / KTEL station":"Πόλη Χανίων / σταθμός ΚΤΕΛ", "Fira (main town bus station)":"Φηρά (κεντρικός σταθμός λεωφορείων)", "City centre (Aristotelous · White Tower)":"Κέντρο πόλης (Αριστοτέλους · Λευκός Πύργος)", "Heraklion centre / port — door to door":"Κέντρο/λιμάνι Ηρακλείου — πόρτα-πόρτα", "Chania town — door to door":"Πόλη Χανίων — πόρτα-πόρτα", "Fira — door to door":"Φηρά — πόρτα-πόρτα", "Rhodes Town — door to door":"Πόλη Ρόδου — πόρτα-πόρτα", "City centre — door to door":"Κέντρο πόλης — πόρτα-πόρτα",
    "Piraeus port":"Λιμάνι Πειραιά", "Rafina port":"Λιμάνι Ραφήνας", "Mainland coaches":"ΚΤΕΛ προς ηπειρωτική Ελλάδα", "South Athens":"Νότια Αθήνα",
    "X96 · €5.50 · Crete, Cyclades, Dodecanese":"X96 · €5,50 · Κρήτη, Κυκλάδες, Δωδεκάνησα", "KTEL · €3 · Andros, Tinos, Mykonos, Evia · Exits 2–3":"ΚΤΕΛ · €3 · Άνδρος, Τήνος, Μύκονος, Εύβοια · Έξοδοι 2–3", "X93 · €5.50 · Kifisós / Liossíon":"X93 · €5,50 · Κηφισός / Λιοσίων", "X97 · €5.50 · Elliniko / Dafni":"X97 · €5,50 · Ελληνικό / Δάφνη",
    "Ferries to Crete, Cyclades, Dodecanese":"Πλοία για Κρήτη, Κυκλάδες, Δωδεκάνησα", "Ferries to Andros, Tinos, Mykonos, Evia · from Exits 2–3":"Πλοία για Άνδρο, Τήνο, Μύκονο, Εύβοια · από τις Εξόδους 2–3", "KTEL coaches to the rest of Greece":"ΚΤΕΛ προς την υπόλοιπη Ελλάδα",
    "every ~30 min":"περίπου κάθε 30 λεπτά", "~6 min walk":"~6 λεπτά με τα πόδια", "~3 min walk":"~3 λεπτά με τα πόδια",
    "Tap contactless at the gate":"Πλήρωσε ανέπαφα στην πύλη", "Tap contactless onboard":"Πλήρωσε ανέπαφα στο λεωφορείο", "Card accepted":"Δέχεται κάρτα",
    "Fare & service hours verified Aug 2026.":"Οι τιμές και τα ωράρια υπηρεσίας έχουν επαληθευτεί τον Αύγ. 2026.",
    "Fares & service hours verified Aug 2026. Metro/rail show exact clock-face times; the X95 shows live arrivals from OASA when buses are running, otherwise the timetable. Always confirm at the stop.":"Οι τιμές και τα ωράρια υπηρεσίας έχουν επαληθευτεί τον Αύγ. 2026. Μετρό/τρένο δείχνουν προγραμματισμένες ώρες, ενώ το X95 δείχνει ζωντανές αφίξεις από τον ΟΑΣΑ όταν τα λεωφορεία λειτουργούν, αλλιώς το πρόγραμμα. Έλεγξε πάντα στη στάση.",
    "Sample data — fares and times are illustrative and not yet verified. Departure times are estimated from the listed frequency. Confirm at the stop.":"Ενδεικτικά δεδομένα — τιμές και ώρες δεν έχουν ακόμη επαληθευτεί. Οι αναχωρήσεις υπολογίζονται από τη δηλωμένη συχνότητα. Έλεγξε στη στάση.",
    "Cheapest and never closes, but slow in traffic. Buy at the booth or just tap your card on the bus.":"Η φθηνότερη επιλογή και λειτουργεί όλο το 24ωρο, αλλά καθυστερεί στην κίνηση. Αγόρασε εισιτήριο στο εκδοτήριο ή πλήρωσε ανέπαφα στο λεωφορείο. Ζωντανές ώρες όταν λειτουργούν τα λεωφορεία, αλλιώς το πρόγραμμα.",
    "Fewer trains than the metro — best if you're heading to the central rail station.":"Λιγότερα τρένα από το μετρό — καλύτερο αν κατευθύνεσαι στον κεντρικό σιδηροδρομικό σταθμό.",
    "Flat fare €28 daytime · €38 night (00:00–05:00) to the city centre (raised Sep 2026).":"Σταθερή χρέωση €28 την ημέρα · €38 τη νύχτα (00:00–05:00) προς το κέντρο (αύξηση Σεπ. 2026).",
    "Flat fare €50 daytime (05:00–24:00) · €65 night (00:00–05:00) to the city centre (raised Sep 2026).":"Σταθερή χρέωση €50 την ημέρα (05:00–24:00) · €65 τη νύχτα (00:00–05:00) προς το κέντρο (αύξηση Σεπ. 2026).",
    "€9 flat airport fare (not the standard €1.20 ticket). Return €16, valid 48h.":"€9 σταθερή τιμή αεροδρομίου (όχι το κανονικό εισιτήριο €1,20). Επιστροφή €16, ισχύει 48 ώρες.",
    "Irregular KTEL timetable (not flight-timed) — the next time shown is an estimate; check the posted schedule at the stop. €2.50 from the driver, cash.":"Ακανόνιστο πρόγραμμα ΚΤΕΛ (δεν είναι συνδεδεμένο με τις πτήσεις) — η επόμενη ώρα είναι εκτίμηση· έλεγξε το αναρτημένο πρόγραμμα στη στάση. €2,50 από τον οδηγό, μετρητά.",
    "Summer: about hourly, roughly 07:25–21:10. Winter: about six buses a day, last around 19:10 — the time shown is an estimate from the summer pattern, check the posted schedule. No night service; arrange a taxi for early/late flights. All airport buses terminate at Fira bus station.":"Καλοκαίρι: περίπου ανά ώρα, ~07:25–21:10. Χειμώνας: περίπου έξι δρομολόγια την ημέρα, τελευταίο γύρω στις 19:10 — η ώρα που βλέπεις είναι εκτίμηση από το καλοκαιρινό μοτίβο, έλεγξε το αναρτημένο πρόγραμμα. Δεν υπάρχει νυχτερινό δρομολόγιο· κανόνισε ταξί για πολύ πρωινές/βραδινές πτήσεις. Όλα τα λεωφορεία του αεροδρομίου τερματίζουν στον σταθμό Φηρών.",
    "€2 airport fare (not the standard €0.90 ticket). Buy at the arrivals machines or onboard — no change given. 01X also stops at the railway station & KTEL Makedonia.":"€2 τιμή αεροδρομίου (όχι το κανονικό εισιτήριο €0,90). Αγόρασε από τα μηχανήματα στις αφίξεις ή μέσα στο λεωφορείο — δεν δίνονται ρέστα. Το 01Χ σταματά επίσης στον σιδηροδρομικό σταθμό και στο ΚΤΕΛ Μακεδονία.",
    "€1.30 from the kiosk, €2.30 from the driver — cash. No service after midnight; validate on board.":"€1,30 από το περίπτερο, €2,30 από τον οδηγό — μετρητά. Δεν υπάρχει υπηρεσία μετά τα μεσάνυχτα· επικύρωσε το εισιτήριο μέσα στο λεωφορείο.",
    "M3 to <b>Syntagma</b> → change to the <b>red line (M2)</b>, 1 stop":"Μ3 έως <b>Σύνταγμα</b> → αλλαγή στην <b>κόκκινη γραμμή (Μ2)</b>, 1 στάση",
    "M3 <b>direct</b>, then walk up":"Μ3 <b>απευθείας</b>, μετά περπάτημα προς τα πάνω", "Syntagma, then ~8 min walk":"Σύνταγμα, μετά ~8 λεπτά με τα πόδια", "Monastiraki, then ~10 min walk":"Μοναστηράκι, μετά ~10 λεπτά με τα πόδια",
    "M3 <b>direct</b> — airport trains run through to Piraeus, no change":"Μ3 <b>απευθείας</b> — τα τρένα του αεροδρομίου συνεχίζουν ως τον Πειραιά, χωρίς αλλαγή",
    "Stay on: the blue line continues past Monastiraki to Piraeus (the station is by gate E5). If the screen says ΑΙΓΑΛΕΩ, change there to the next M3 train.":"Μείνε μέσα: η μπλε γραμμή συνεχίζει μετά το Μοναστηράκι ως τον Πειραιά (ο σταθμός είναι δίπλα στην πύλη Ε5). Αν η οθόνη γράφει ΑΙΓΑΛΕΩ, άλλαξε εκεί στο επόμενο τρένο της Μ3.",
    "Piraeus → Airport (M3 direct)":"Πειραιάς → Αεροδρόμιο (Μ3 απευθείας)",
    "M3 platform at Piraeus station, towards Airport — the train must say ΑΕΡΟΔΡΟΜΙΟ / AIRPORT":"Αποβάθρα Μ3 στον σταθμό Πειραιά, προς Αεροδρόμιο — το τρένο πρέπει να γράφει ΑΕΡΟΔΡΟΜΙΟ",
    "Every other M3 train from Piraeus runs through to the airport — no change. Times are estimated from the Monastiraki airport timetable (~19 min earlier). One €9 airport ticket.":"Κάθε δεύτερο τρένο της Μ3 από τον Πειραιά πάει απευθείας αεροδρόμιο — χωρίς αλλαγή. Οι ώρες υπολογίζονται από το ωράριο του Μοναστηρακίου (~19 λεπτά νωρίτερα). Ένα εισιτήριο αεροδρομίου €9.",
    "~62 min":"~62 λεπτά",
    "Larissa station is on the <b>red line (M2)</b>, 4 stops from Syntagma — best if you're heading to the rail station itself":"Ο Σταθμός Λαρίσης είναι στην <b>κόκκινη γραμμή (Μ2)</b>, 4 στάσεις από το Σύνταγμα — ιδανικό αν πηγαίνεις στον ίδιο τον σιδηροδρομικό σταθμό",
    "Piraeus":"Πειραιάς", "Arrivals level, between Exits 2–3, outer lane opposite Sofitel":"Επίπεδο αφίξεων, ανάμεσα στις Εξόδους 2–3, εξωτερική λωρίδα απέναντι από το Sofitel",
    "next":"επόμενο", "first":"πρώτο", "live · ":"ζωντανά · ", "in ":"σε ", "m":"λ", "h":"ώ",
  }
};

I18N.el.airportName="Αεροδρόμιο Αθηνών"; I18N.el.cityCentre="κέντρο πόλης"; I18N.el.whereHeaded="Πού κατευθύνεσαι;"; I18N.el["Athens Airport"]="Αεροδρόμιο Αθηνών"; I18N.el["Athens (ATH)"]="Αθήνα (ATH)"; I18N.el["Heraklion (HER)"]="Ηράκλειο (HER)"; I18N.el["Chania (CHQ)"]="Χανιά (CHQ)"; I18N.el["Santorini (JTR)"]="Σαντορίνη (JTR)"; I18N.el["Thessaloniki (SKG)"]="Θεσσαλονίκη (SKG)"; I18N.el["Attica"]="Αττική"; I18N.el["Crete"]="Κρήτη"; I18N.el["Cyclades"]="Κυκλάδες"; I18N.el["Macedonia"]="Μακεδονία"; I18N.el["Dodecanese"]="Δωδεκάνησα"; I18N.el["Heraklion Airport to town"]="Αεροδρόμιο Ηρακλείου προς πόλη"; I18N.el["Chania Airport to town"]="Αεροδρόμιο Χανίων προς πόλη"; I18N.el["Santorini Airport to Fira"]="Αεροδρόμιο Σαντορίνης προς Φηρά"; I18N.el["Rhodes Airport to Rhodes Town"]="Αεροδρόμιο Ρόδου προς πόλη Ρόδου"; I18N.el["Thessaloniki Airport to the city centre"]="Αεροδρόμιο Θεσσαλονίκης προς κέντρο"; I18N.el["Athens Airport to the city centre"]="Αεροδρόμιο Αθηνών προς κέντρο";I18N.el.kicker="Ελλάδα · αεροδρόμιο → πόλη"; I18N.el.hero1="Έφτασες."; I18N.el.hero2="Τώρα φύγαμε."; I18N.el.findAirport="Βρες το αεροδρόμιό σου."; I18N.el.heroCopy="Δες την επόμενη χρήσιμη επιλογή προς την πόλη — με τιμή, χρόνο και σημείο επιβίβασης."; I18N.el.whereLanded="Πού προσγειώθηκες;"; I18N.el.liveWhere="ΖΩΝΤΑΝΑ ΟΠΟΥ ΥΠΑΡΧΟΥΝ"; I18N.el.whatNext="Τι ακολουθεί"; I18N.el.pickAirport="Διάλεξε αεροδρόμιο."; I18N.el.nextDesktop="Η σελίδα του αεροδρομίου βάζει πρώτη τη γρηγορότερη επιλογή και μετά δείχνει εναλλακτικές, τιμές, χρόνους και ακριβή διαδρομή με τα πόδια από τις αφίξεις."; I18N.el.nextMobile="Πρώτα η γρηγορότερη επιλογή. Μετά εναλλακτικές, τιμές, χρόνοι και σημείο περπατήματος από τις αφίξεις."; I18N.el.dataStatus="Κατάσταση δεδομένων"; I18N.el.liveMeans="σημαίνει πραγματική ροή αναχωρήσεων. Τα προγραμματισμένα και τα εκτιμώμενα δρομολόγια επισημαίνονται ξεχωριστά."; I18N.el.footer="ΠΡΩΤΑ ΔΗΜΟΣΙΑ ΣΥΓΚΟΙΝΩΝΙΑ · ΚΑΙ ΠΛΗΡΟΦΟΡΙΕΣ ΤΑΞΙ · ΧΩΡΙΣ ΠΡΟΩΘΗΣΗ ΚΡΑΤΗΣΗΣ";
I18N.el["Trains"]="Τρένα";I18N.el["Exit 5"]="Έξοδος 5";I18N.el["Exit 2–3"]="Έξοδοι 2–3";I18N.el["Exits 2–3"]="Έξοδοι 2–3";I18N.el["Exit 3"]="Έξοδος 3";I18N.el["Athens Central (Larissa)"]="Σταθμός Λαρίσης";I18N.el["Athens Central (Larissa Station)"]="Σταθμός Λαρίσης";I18N.el["Rhodes (RHO)"]="Ρόδος (RHO)";I18N.el["Rhodes Town"]="πόλη της Ρόδου";I18N.el["RODA bus · to Rhodes Town"]="Λεωφορείο RODA · προς πόλη Ρόδου";I18N.el["RODA bus · Airport → Rhodes"]="Λεωφορείο RODA · Αεροδρόμιο → Ρόδος";I18N.el["frequent · see timetable"]="συχνά · δες το πρόγραμμα";I18N.el["Bus stop between the old and new terminals"]="Στάση λεωφορείου ανάμεσα στο παλιό και το νέο τερματικό";I18N.el["€2.50 from the ticket desk, €2.60 from the driver. Direct RODA service to Rhodes Town; the last stop is ~5 min walk from the Old Town. The airport bus stop is between the old and new terminals. Timetables vary by season and day; check the current schedule before travelling."]="€2,50 από το εκδοτήριο, €2,60 από τον οδηγό. Απευθείας δρομολόγιο RODA προς την πόλη της Ρόδου· η τελευταία στάση είναι ~5 λεπτά με τα πόδια από την Παλιά Πόλη. Η στάση του αεροδρομίου βρίσκεται ανάμεσα στο παλιό και το νέο τερματικό. Τα δρομολόγια αλλάζουν ανά εποχή και ημέρα· έλεγξε το τρέχον πρόγραμμα πριν ταξιδέψεις."; I18N.el["~35 min"]="~35 λεπτά"; I18N.el["Aug 2026"]="Αύγ. 2026"; I18N.el["Sep 2026"]="Σεπ. 2026";
I18N.el["City bus (lines 6 · 12 · 10 · 11) · look for ‘ΗΡΑΚΛΕΙΟ / IRAKLIO’ on the front"]="Αστικό λεωφορείο (γραμμές 6 · 12 · 10 · 11) · αναζήτησε «ΗΡΑΚΛΕΙΟ / IRAKLIO» στην μπροστινή πλευρά";
I18N.el["€1.30 from the kiosk or the Astiko KTEL app, €2.30 from the driver — cash on board. Several lines (6, 12, 10, 11) leave the airport for the centre; take any bus showing ΗΡΑΚΛΕΙΟ. Times are from the official timetables: lines 6 and 12 in winter, line 6 in summer (12 adds more). Last bus around 00:30, no night service."]="€1,30 από το περίπτερο ή την εφαρμογή του Αστικού ΚΤΕΛ, €2,30 από τον οδηγό — μετρητά μέσα στο λεωφορείο. Αρκετές γραμμές (6, 12, 10, 11) φεύγουν από το αεροδρόμιο για το κέντρο· πάρε όποιο λεωφορείο γράφει ΗΡΑΚΛΕΙΟ. Οι ώρες είναι το επίσημο πρόγραμμα της γραμμής 6 (κάθε 15 λεπτά το μεγαλύτερο μέρος της ημέρας, και τα Σαββατοκύριακα)· η γραμμή 12 προσθέτει κι άλλα. Τελευταίο γύρω στις 00:30, χωρίς νυχτερινό.";
I18N.el["KTEL Chania bus · buy from the driver or the kiosk"]="ΚΤΕΛ Χανίων · εισιτήριο από τον οδηγό ή το εκδοτήριο";
I18N.el["every ~30 min · sparse before 08:00"]="κάθε ~30 λεπτά · αραιά πριν τις 08:00";
I18N.el["Bus waiting area outside arrivals, next to the taxi rank"]="Χώρος αναμονής λεωφορείων έξω από τις αφίξεις, δίπλα στην πιάτσα ταξί";
I18N.el["Summer 2026 timetable; KTEL publishes a new sheet every month and winter runs thinner (last buses ~21:00–22:00), so check the posted schedule at the stop. About €2.70 from the driver or the kiosk, cash. Terminates at the KTEL station, ~10 min walk from the Old Town."]="Θερινό πρόγραμμα 2026· το ΚΤΕΛ βγάζει νέο φύλλο κάθε μήνα και τον χειμώνα τα δρομολόγια αραιώνουν (τελευταία ~21:00–22:00), οπότε έλεγξε το αναρτημένο πρόγραμμα στη στάση. Περίπου €2,70 από τον οδηγό ή το εκδοτήριο, μετρητά. Τερματίζει στον σταθμό ΚΤΕΛ, ~10 λεπτά με τα πόδια από την Παλιά Πόλη.";
I18N.el["hourly in summer · ~6/day in winter"]="ανά ώρα το καλοκαίρι · ~6/ημέρα τον χειμώνα";
I18N.el["Bus stop by the arrivals exit, opposite the taxi rank"]="Στάση λεωφορείου δίπλα στην έξοδο αφίξεων, απέναντι από την πιάτσα ταξί";
I18N.el["Summer programme shown (last bus 22:10, sometimes a 23:10). Winter (Nov–Mar) drops to about six buses a day, last around 19:10 — winter times here are an estimate until KTEL publishes the sheet. €2.20 cash to the driver. All airport buses terminate at Fira bus station; no night service, so arrange a taxi for early/late flights."]="Εμφανίζεται το θερινό πρόγραμμα (τελευταίο 22:10, ενίοτε 23:10). Τον χειμώνα (Νοέ.–Μάρ.) πέφτει σε περίπου έξι δρομολόγια την ημέρα, τελευταίο γύρω στις 19:10 — οι χειμερινές ώρες εδώ είναι εκτίμηση μέχρι να δημοσιεύσει το ΚΤΕΛ το πρόγραμμα. €2,20 μετρητά στον οδηγό. Όλα τα λεωφορεία του αεροδρομίου τερματίζουν στον σταθμό Φηρών· δεν υπάρχει νυχτερινό, κανόνισε ταξί για πολύ πρωινές/βραδινές πτήσεις.";
I18N.el["Rhodes Town (Averof St · New Market)"]="Πόλη της Ρόδου (οδός Αβέρωφ · Νέα Αγορά)";
I18N.el["€3 from the driver (cash — buying on board is the norm at the airport). Summer 2026 timetable shown May–mid Oct, winter 2026/27 otherwise; RODA changes times without notice, so check the display at the stop. Terminates at the RODA West Side terminal on Averof St by the New Market — ~5 min walk to the Old Town."]="€3 από τον οδηγό (μετρητά — στο αεροδρόμιο το εισιτήριο βγαίνει μέσα στο λεωφορείο). Εμφανίζεται το θερινό πρόγραμμα 2026 Μάιο–μέσα Οκτωβρίου, αλλιώς το χειμερινό μοτίβο 2025/26· η ΡΟΔΑ αλλάζει ώρες χωρίς προειδοποίηση, οπότε έλεγξε την οθόνη στη στάση. Τερματίζει στον σταθμό της ΡΟΔΑ (Δυτική πλευρά) στην οδό Αβέρωφ δίπλα στη Νέα Αγορά — ~5 λεπτά με τα πόδια ως την Παλιά Πόλη.";
I18N.el["every ~20–25 min · ~30 min overnight"]="κάθε ~20–25 λεπτά · ~30 λεπτά τη νύχτα";
I18N.el["Arrivals level, in front of Exit 4 (Terminal 1)"]="Επίπεδο αφίξεων, μπροστά από την Έξοδο 4 (Τερματικός 1)";
I18N.el["€2 airport fare, official (the €2.50 day pass is not valid on it). No paper tickets since Jan 2026: buy at the OSETH booth or machines at arrivals, in the OSETH app, or on board by card/contactless only — no cash on the bus. 01X also stops at the New Railway Station & KTEL Makedonia; 01N is the slower overnight stopping service."]="€2 επίσημη τιμή αεροδρομίου (το ημερήσιο €2,50 δεν ισχύει). Χωρίς χάρτινα εισιτήρια από τον Ιαν. 2026: αγόρασε από το εκδοτήριο ή τα μηχανήματα του ΟΣΕΘ στις αφίξεις, από την εφαρμογή ΟΣΕΘ, ή μέσα στο λεωφορείο μόνο με κάρτα/ανέπαφα — όχι μετρητά. Το 01Χ σταματά και στον Νέο Σιδηροδρομικό Σταθμό & στο ΚΤΕΛ Μακεδονία· το 01Ν είναι το πιο αργό νυχτερινό με όλες τις στάσεις.";
I18N.el["City centre via Metro (Nea Elvetia)"]="Κέντρο μέσω Μετρό (Νέα Ελβετία)";
I18N.el["Bus 02X to Nea Elvetia Metro, then Metro to Venizelou"]="Λεωφορείο 02Χ ως το Μετρό Νέα Ελβετία, μετά Μετρό ως Βενιζέλου";
I18N.el["02X frequent · metro every 3–8 min"]="02Χ συχνό · μετρό κάθε 3–8 λεπτά";
I18N.el["Bus 02X (€2, ~8 min) to Nea Elvetia metro station, then the Metro (€0.60, ~12 min, every 3–8 min) to Venizelou/Agia Sofia in the centre. Two separate tickets — no combined fare. Avoids road traffic; 02X frequency is an estimate. A new 03X to Mikra metro station started Aug 2026."]="Λεωφορείο 02Χ (€2, ~8 λεπτά) ως τον σταθμό Μετρό Νέα Ελβετία, μετά Μετρό (€0,60, ~12 λεπτά, κάθε 3–8 λεπτά) ως Βενιζέλου/Αγία Σοφία στο κέντρο. Δύο ξεχωριστά εισιτήρια — δεν υπάρχει συνδυαστικό. Αποφεύγει την κίνηση· η συχνότητα του 02Χ είναι εκτίμηση. Από τον Αύγ. 2026 λειτουργεί και το 03Χ ως τον σταθμό Μίκρα.";
Object.assign(I18N.el,{
 "~70 min": "~70 λεπτά",
 "~100 min": "~100 λεπτά",
 "~80 min": "~80 λεπτά",
 "~75 min": "~75 λεπτά",
 "~45 min": "~45 λεπτά",
 "Return ticket €16 · reduced fare €4.50": "Με επιστροφή €16 · μειωμένο €4,50",
 "Reduced fare €2.70": "Μειωμένο εισιτήριο €2,70",
 "Syntagma, then ~15 min walk": "Σύνταγμα, μετά ~15 λεπτά περπάτημα",
 "Metered — the €50/€65 flat fare applies only to the centre. Estimate.": "Με μετρητή — η σταθερή χρέωση €50/€65 ισχύει μόνο για το κέντρο. Εκτίμηση.",
 "By day it ends at the Drapetsona side (gate E1); buses leaving the airport 18:25–03:35 end at Karaiskaki Square, by the metro. Gates: E1 Dodecanese · E2–E3 Crete · E6–E10 Cyclades.": "Τη μέρα τερματίζει στην πλευρά της Δραπετσώνας (πύλη Ε1)· όσα φεύγουν από το αεροδρόμιο 18:25–03:35 τερματίζουν στην πλατεία Καραϊσκάκη, δίπλα στο Μετρό. Πύλες: Ε1 Δωδεκάνησα · Ε2–Ε3 Κρήτη · Ε6–Ε10 Κυκλάδες.",
 "Runs 24 hours. Departures from OASA's official timetable. Tap a contactless card on the blue validator once on boarding; no tickets sold by the driver.": "24ωρο. Αναχωρήσεις από το επίσημο πρόγραμμα του ΟΑΣΑ. Ανέπαφη κάρτα στο μπλε μηχάνημα μία φορά στην επιβίβαση· ο οδηγός δεν πουλά εισιτήρια.",
 "Runs 24 hours. Departures from OASA's official timetable. Contactless card on board, €5.50.": "24ωρο. Αναχωρήσεις από το επίσημο πρόγραμμα του ΟΑΣΑ. Ανέπαφη κάρτα στο λεωφορείο, €5,50.",
 "every ~15 min · ~20–40 overnight": "κάθε ~15 λεπτά · νύχτα ~20–40",
 "hourly at :32": "κάθε ώρα στις :32",
 "every ~30 min in summer · ~11 a day in winter": "κάθε ~30 λεπτά το καλοκαίρι · ~11 τη μέρα τον χειμώνα",
 "hourly in summer · ~4 a day in winter": "κάθε ώρα το καλοκαίρι · ~4 τη μέρα τον χειμώνα",
 "€1.30 from the kiosk or the Astiko KTEL app, €2.30 from the driver — cash on board. Several lines (6, 12, 10, 11) leave the airport for the centre; take any bus showing ΗΡΑΚΛΕΙΟ. Times are from the official timetables: lines 6 and 12 in winter, line 6 in summer (12 adds more). Last bus around 00:30, no night service.": "€1,30 από το περίπτερο ή την εφαρμογή του Αστικού ΚΤΕΛ, €2,30 από τον οδηγό — μετρητά στο λεωφορείο. Αρκετές γραμμές (6, 12, 10, 11) φεύγουν από το αεροδρόμιο για το κέντρο· πάρε όποιο γράφει ΗΡΑΚΛΕΙΟ. Ώρες από τα επίσημα προγράμματα: γραμμές 6 και 12 τον χειμώνα, γραμμή 6 το καλοκαίρι (η 12 προσθέτει κι άλλα). Τελευταίο γύρω στις 00:30, χωρίς νυχτερινό.",
 "KTEL changes this timetable every month, and in winter almost every day differs (about 11–13 buses, with gaps up to 3 hours), so check the posted schedule at the stop. About €2.70 from the driver or the kiosk, cash. Terminates at the KTEL station, ~10 min walk from the Old Town.": "Το ΚΤΕΛ αλλάζει το πρόγραμμα κάθε μήνα, και τον χειμώνα διαφέρει σχεδόν κάθε μέρα (περίπου 11–13 λεωφορεία, με κενά έως 3 ώρες), οπότε δες το αναρτημένο πρόγραμμα στη στάση. Περίπου €2,70 στον οδηγό ή στο εκδοτήριο, μετρητά. Τερματίζει στον σταθμό ΚΤΕΛ, ~10 λεπτά με τα πόδια από την Παλιά Πόλη.",
 "Summer: hourly, last bus 22:10. Winter (Nov–Mar): only four sure buses a day, 09:10–15:10; KTEL sometimes adds weekday runs, so check the sheet at the stop. €2.20 cash to the driver. All airport buses terminate at Fira bus station; no night service, so arrange a taxi for early/late flights.": "Καλοκαίρι: κάθε ώρα, τελευταίο 22:10. Χειμώνας (Νοε–Μαρ): μόνο τέσσερα σίγουρα δρομολόγια τη μέρα, 09:10–15:10· το ΚΤΕΛ προσθέτει μερικές φορές κι άλλα τις καθημερινές, δες το πρόγραμμα στη στάση. €2,20 μετρητά στον οδηγό. Όλα τα λεωφορεία του αεροδρομίου τερματίζουν στον σταθμό των Φηρών· νυχτερινό δεν υπάρχει, οπότε κανόνισε ταξί για πολύ πρωινή ή βραδινή πτήση.",
 "€3 from the driver (cash — buying on board is the norm at the airport). Summer 2026 timetable shown May–mid Oct, winter 2026/27 otherwise; RODA changes times without notice, so check the display at the stop. Terminates at the RODA West Side terminal on Averof St by the New Market — ~5 min walk to the Old Town.": "€3 στον οδηγό (μετρητά — στο αεροδρόμιο το εισιτήριο βγαίνει συνήθως μέσα). Μάιο–μέσα Οκτωβρίου δείχνουμε το θερινό πρόγραμμα 2026, αλλιώς το χειμερινό 2026/27· η RODA αλλάζει ώρες χωρίς προειδοποίηση, οπότε δες τον πίνακα στη στάση. Τερματίζει στον σταθμό RODA West Side στην οδό Αβέρωφ, δίπλα στη Νέα Αγορά — ~5 λεπτά με τα πόδια από την Παλιά Πόλη."
});
I18N.el["~15 min"]="~15 λεπτά"; I18N.el["Proastiakos"]="Προαστιακό"; I18N.el["M3"]="Μ3"; I18N.el["M1 → M3"]="Μ1 → Μ3"; I18N.el["M2 → M3"]="Μ2 → Μ3";
Object.assign(I18N.el,{
 "Syntagma → Airport":"Σύνταγμα → Αεροδρόμιο","Monastiraki → Airport":"Μοναστηράκι → Αεροδρόμιο","Piraeus → Airport":"Πειραιάς → Αεροδρόμιο","Piraeus → Monastiraki → Airport":"Πειραιάς → Μοναστηράκι → Αεροδρόμιο","Athens (Larissa) → Airport":"Σταθμός Λαρίσης → Αεροδρόμιο","Larissa → Syntagma → Airport":"Λαρίσης → Σύνταγμα → Αεροδρόμιο","Kifisos coach station → Airport":"ΚΤΕΛ Κηφισού → Αεροδρόμιο",
 "Larissa station":"Σταθμός Λαρίσης","Kifisos coaches":"ΚΤΕΛ Κηφισού","Piraeus":"Πειραιάς","Metro M1 → M3":"Μετρό Μ1 → Μ3","Metro M2 → M3":"Μετρό Μ2 → Μ3",
 "~42 min":"~42 λεπτά","~44 min":"~44 λεπτά","~68 min":"~68 λεπτά","~55 min":"~55 λεπτά","~65 min":"~65 λεπτά","~90 min":"~90 λεπτά",
 "M3 platform towards Airport (direction Doukissis Plakentias)":"Αποβάθρα Μ3 προς Αεροδρόμιο (κατεύθυνση Δουκ. Πλακεντίας)","M3 platform towards Airport":"Αποβάθρα Μ3 προς Αεροδρόμιο",
 "From the airport station up the walkway to Departures, ~6 min":"Από τον σταθμό του αεροδρομίου, από τη γέφυρα ως τις Αναχωρήσεις, ~6 λεπτά",
 "Drops you at the Departures level, ~2 min":"Σε αφήνει στο επίπεδο Αναχωρήσεων, ~2 λεπτά",
 "X95 terminus on Othonos St, south side of Syntagma Square (moves to Amalias Ave on event days)":"Αφετηρία Χ95 στην οδό Όθωνος, νότια πλευρά της πλατείας Συντάγματος (σε εκδηλώσεις μεταφέρεται στη Βασ. Αμαλίας)",
 "~10 min walk to the X95 terminus on Othonos St at Syntagma":"~10 λεπτά με τα πόδια ως την αφετηρία του Χ95 στην οδό Όθωνος, Σύνταγμα",
 "By day from Akti Vasileiadi (Ministry of Shipping, Drapetsona end of the port); 20:40–04:35 from Karaiskaki Square":"Τη μέρα από την Ακτή Βασιλειάδη (Υπουργείο Ναυτιλίας, προς Δραπετσώνα)· ~20:30–04:30 από την πλατεία Καραϊσκάκη",
 "M1 (green) to Monastiraki, change to M3 for the airport train — allow ~25 min to Monastiraki":"Μ1 (πράσινη) ως Μοναστηράκι, αλλαγή στη Μ3 για το τρένο αεροδρομίου — υπολόγισε ~25 λεπτά ως Μοναστηράκι",
 "Proastiakos platform towards Airport (Hellenic Train)":"Αποβάθρα Προαστιακού προς Αεροδρόμιο (Hellenic Train)",
 "M2 (red) four stops to Syntagma, change to M3 — allow ~8 min":"Μ2 (κόκκινη) τέσσερις στάσεις ως Σύνταγμα, αλλαγή στη Μ3 — υπολόγισε ~8 λεπτά",
 "Terminus inside the KTEL Kifisou station (line 052 departure point); also calls at Liossion station":"Αφετηρία μέσα στον σταθμό ΚΤΕΛ Κηφισού (στην αφετηρία της γραμμής 052)· περνά και από τον σταθμό Λιοσίων",
 "Only every other train continues to the airport — check the destination board says ΑΕΡΟΔΡΟΜΙΟ / AIRPORT. First airport train 05:53 (arrives 06:35), last 23:18 (arrives 23:58). €9 airport ticket, tap at the gate.":"Μόνο ένα στα δύο τρένα συνεχίζει ως το αεροδρόμιο — κοίτα να γράφει ΑΕΡΟΔΡΟΜΙΟ / AIRPORT. Πρώτο τρένο αεροδρομίου 05:53 (φτάνει 06:35), τελευταίο 23:18 (φτάνει 23:58). Εισιτήριο αεροδρομίου €9, ανέπαφα στην πύλη.",
 "Only every other train continues to the airport — check the board says ΑΕΡΟΔΡΟΜΙΟ / AIRPORT. First airport train 05:51, last 23:15. €9 airport ticket.":"Μόνο ένα στα δύο τρένα συνεχίζει ως το αεροδρόμιο — κοίτα να γράφει ΑΕΡΟΔΡΟΜΙΟ / AIRPORT. Πρώτο τρένο αεροδρομίου 05:51, τελευταίο 23:15. Εισιτήριο αεροδρομίου €9.",
 "Runs 24 hours. Day headway ~15–20 min, ~25–30 min after 01:00 (headways from published timetables, not live). Tap a contactless card on the blue validator once on boarding; no tickets sold by the driver.":"24ωρο. Τη μέρα κάθε ~15–20 λεπτά, μετά τη 01:00 κάθε ~25–30 (συχνότητες από δημοσιευμένα δρομολόγια, όχι ζωντανά). Ανέπαφη κάρτα στο μπλε μηχάνημα μία φορά στην επιβίβαση· ο οδηγός δεν πουλά εισιτήρια.",
 "Runs 24 hours from Syntagma (~10 min walk). Contactless card on board, €5.50.":"24ωρο από το Σύνταγμα (~10 λεπτά με τα πόδια). Ανέπαφη κάρτα στο λεωφορείο, €5,50.",
 "Official flat fare from the centre: €50 by day, €65 between 00:00 and 05:00 — counted from when you get in.":"Επίσημη σταθερή χρέωση από το κέντρο: €50 τη μέρα, €65 από 00:00 ως 05:00 — με βάση την ώρα επιβίβασης.",
 "Official flat fare from the centre: €50 by day, €65 between 00:00 and 05:00.":"Επίσημη σταθερή χρέωση από το κέντρο: €50 τη μέρα, €65 από 00:00 ως 05:00.",
 "Runs 24 hours. Day headway ~20–30 min, night ~30–40 (published timetables, not live). Contactless card on board, €5.50.":"24ωρο. Τη μέρα κάθε ~20–30 λεπτά, τη νύχτα ~30–40 (δημοσιευμένα δρομολόγια, όχι ζωντανά). Ανέπαφη κάρτα στο λεωφορείο, €5,50.",
 "Times shown are the airport train leaving Monastiraki minus ~25 min for the M1 leg; check the M3 board says AIRPORT. One €9 airport ticket covers both.":"Οι ώρες είναι το τρένο αεροδρομίου από Μοναστηράκι μείον ~25 λεπτά για το σκέλος της Μ1· κοίτα να γράφει AIRPORT. Ένα εισιτήριο αεροδρομίου €9 καλύπτει και τα δύο.",
 "Metered from Piraeus — the €50/€65 flat fare applies only to the centre. Estimate.":"Με μετρητή από τον Πειραιά — η σταθερή χρέωση €50/€65 ισχύει μόνο από το κέντρο. Εκτίμηση.",
 "Hourly at :04 from 06:04 to 22:04, plus early trains 04:13, 04:36, 04:54 (and 05:19 on weekdays) — the only rail option before the first metro. 45 min to the airport. Same €9 airport ticket as the metro.":"Κάθε ώρα και :04 από 06:04 ως 22:04, συν πρωινά 04:13, 04:36, 04:54 (και 05:19 τις καθημερινές) — η μόνη σιδηροδρομική επιλογή πριν το πρώτο μετρό. 45 λεπτά ως το αεροδρόμιο. Ίδιο εισιτήριο αεροδρομίου €9 με το μετρό.",
 "Times shown are the airport train leaving Syntagma minus ~8 min for the M2 leg.":"Οι ώρες είναι το τρένο αεροδρομίου από Σύνταγμα μείον ~8 λεπτά για το σκέλος της Μ2.",
 "Runs 24 hours. Day headway ~25–35 min, night ~45–60 (published timetables, not live). Contactless card on board, €5.50.":"24ωρο. Τη μέρα κάθε ~25–35 λεπτά, τη νύχτα ~45–60 (δημοσιευμένα δρομολόγια, όχι ζωντανά). Ανέπαφη κάρτα στο λεωφορείο, €5,50.",
 "Metered from Kifisos — the flat fare applies only to the centre. Estimate.":"Με μετρητή από τον Κηφισό — η σταθερή χρέωση ισχύει μόνο από το κέντρο. Εκτίμηση."
});
// Language is determined by the indexable page URL, never by browser state.
let JL_LANG = document.documentElement.lang === "el" ? "el" : "en";
function tr(v){
  if(JL_LANG!=="el" || v==null) return v;
  const s=String(v);
  if(I18N.el[s]) return I18N.el[s];
  const _em=s.match(/^([^\p{L}\p{N}]+\s*)(\p{L}[\s\S]*)$/u);
  if(_em && I18N.el[_em[2]]) return _em[1]+I18N.el[_em[2]];
  if(/^~?\d+(?:\.\d+)? min walk$/.test(s)) return s.replace(/(\d+(?:\.\d+)?)/,"$1") .replace(" min walk"," λεπτά με τα πόδια").replace("~","~");
  if(/^~?\d+(?:\.\d+)?\s*min$/.test(s)) return s.replace("min","λεπτά");
  if(/^every ~/.test(s) && / min/.test(s)) return s.replace(/ min/g," λεπτά");
  if(/^in \d+ min$/.test(s)) return s.replace("in ","σε ").replace(" min"," λεπτά");
  if(/^IN \d+M$/.test(s)) return s.replace("IN ","ΣΕ ").replace("M","Λ");
  if(/^IN \d+H$/.test(s)) return s.replace("IN ","ΣΕ ").replace("H","ΩΡ");
  return s;
}
function trHtml(v){ return tr(v); }
function selectedLangLabel(){ return JL_LANG==="el" ? "ΕΛ" : "EN"; }
const DISC_I18N={HER:"Τιμές και αναχωρήσεις από τα επίσημα στοιχεία του Αστικού ΚΤΕΛ (χειμερινά προγράμματα γραμμών 6 και 12 από 1 Νοε. 2026). Έλεγχος Δεκ. 2026. Έλεγξε πάντα στη στάση.",JTR:"Τιμή και αναχωρήσεις από το ΚΤΕΛ Σαντορίνης (έλεγχος Δεκ. 2026). Τον χειμώνα δείχνουμε μόνο τα σίγουρα δρομολόγια. Έλεγξε πάντα στη στάση.",ATH:"Έλεγχος Δεκ. 2026. Τα Χ95/Χ96/Χ93 δείχνουν τις επίσημες αναχωρήσεις και χρόνους του ΟΑΣΑ, το Μετρό και ο Προαστιακός τα επίσημα ωράρια. Το ΚΤΕΛ Ραφήνας και τα ταξί εκτός κέντρου είναι εκτιμήσεις. Στις αργίες τα ωράρια αλλάζουν. Έλεγξε πάντα στη στάση."};
const DISC_EN={HER:"Fares and departures from the operator's official data (winter timetables of lines 6 and 12 from 1 Nov 2026). Checked Dec 2026. Always confirm at the stop.",JTR:"Fare and departures from KTEL Santorini (checked Dec 2026). In winter we show only the runs we are sure of. Always confirm at the stop.",ATH:"Checked Dec 2026. X95/X96/X93 show OASA's official departures and ride times; metro and suburban rail show official timetables. KTEL Rafina and taxis beyond the centre are estimates. Timetables change on public holidays. Always confirm at the stop."};
const DISC_UNVERIFIED={el:"Ενδεικτικά δεδομένα — τιμές και ώρες προέρχονται από δημοσιευμένα δρομολόγια και αναφορές ταξιδιωτών (έλεγχος Αύγ.–Σεπ. 2026), όχι από επιτόπια επαλήθευση. Οι αναχωρήσεις υπολογίζονται από τη δηλωμένη συχνότητα και αλλάζουν ανά εποχή. Έλεγξε πάντα στη στάση.",en:"Indicative data — fares and times come from published timetables and traveller reports (checked Aug–Sep 2026), not verified on site. Departure times are estimated from the listed frequency and change by season. Always confirm at the stop."};
const DISC_REVERSE={el:"Επίσημα ωράρια: Μετρό, Προαστιακός και αναχωρήσεις Χ95/Χ96/Χ93 του ΟΑΣΑ (έλεγχος Δεκ. 2026). Το ~ σημαίνει υπολογισμένη ώρα, π.χ. σε ενδιάμεση στάση. Στις αργίες τα ωράρια αλλάζουν. Έλεγξε πάντα το τελευταίο δρομολόγιο στη στάση.",en:"Official timetables: metro, suburban rail and OASA's X95/X96/X93 departures (checked Dec 2026). A ~ marks a calculated time, e.g. at an intermediate stop. Timetables change on public holidays. Always confirm the last departure at the stop."};
function discText(code){ const ap=AIRPORTS[code]; if(!ap) return ""; if(typeof document!=="undefined" && document.getElementById("rvcards")) return DISC_REVERSE[JL_LANG==="el"?"el":"en"]; if(ap.verified){ return (JL_LANG==="el"?DISC_I18N[code]:DISC_EN[code])||""; } return DISC_UNVERIFIED[JL_LANG==="el"?"el":"en"]; }
function applyLanguage(){
  document.documentElement.lang=JL_LANG;
  document.querySelectorAll(".lang-switch a").forEach(b=>b.classList.toggle("active",b.dataset.lang===JL_LANG));
  document.querySelectorAll("[data-i18n]").forEach(el=>{ const key=el.dataset.i18n; el.textContent=JL_LANG==="el"?(I18N.el[key]||el.dataset.i18nOriginal||el.textContent):(el.dataset.i18nOriginal||el.textContent); });
  const back=document.getElementById("backlink"); if(back) back.innerHTML=JL_LANG==="el"?"← όλα τα αεροδρόμια":"← all airports";
  const proto=document.querySelector('[data-i18n="prototype"]'); if(proto) proto.textContent=JL_LANG==="el"?"Πρωτότυπο":"Prototype";
  document.querySelectorAll("[data-page-title]").forEach(el=>{el.textContent=JL_LANG==="el"?el.dataset.pageTitleEl:el.dataset.pageTitleEn;});
  document.querySelectorAll("[data-page-intro]").forEach(el=>{el.textContent=JL_LANG==="el"?el.dataset.pageIntroEl:el.dataset.pageIntroEn;});
  if(typeof CODE!=="undefined" && CODE==="ATH" && !document.getElementById("rvcards")){ const h=document.querySelector("h1"); const i=document.querySelector(".intro"); const cur=(typeof DESTSEL!=="undefined"&&DESTSEL[CODE])?AIRPORTS[CODE].destinations.find(x=>x.id===DESTSEL[CODE]):AIRPORTS[CODE].destinations[0]; if(h) h.innerHTML=JL_LANG==="el"?"Αεροδρόμιο Αθηνών → <em id=\"desttitle\">"+tr(cur.title)+"</em>":"Athens Airport → <em id=\"desttitle\">"+cur.title+"</em>"; if(i) i.textContent=JL_LANG==="el"?"Δημόσιες συγκοινωνίες από το αεροδρόμιο Αθηνών (ATH) προς την πόλη — διάλεξε προορισμό. Επίσημες ώρες αναχώρησης.":"Public transport from Athens Airport (ATH) into town — pick where you’re headed. Official departure times."; }
  const disc=document.getElementById("disc"); if(disc && typeof CODE!=="undefined"){ const t=discText(CODE); if(t) disc.textContent=t; else if(disc.dataset.en) disc.textContent=disc.dataset.en; }
  updateTimePicker();
}
function bindLanguage(){
  applyLanguage();
}
if(typeof document!=="undefined") { if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",bindLanguage); else bindLanguage(); }


/* transport mode icons — monochrome wayfinding glyphs */
const MODES = {
  ferry:'<path d="M20 21c-1.39 0-2.78-.47-4-1.32-2.44 1.71-5.56 1.71-8 0-1.22.85-2.61 1.32-4 1.32H2v2h2c1.38 0 2.74-.35 4-.99 2.52 1.29 5.48 1.29 8 0 1.26.65 2.62.99 4 .99h2v-2h-2zM3.95 19H4c1.6 0 3.02-.88 4-2 .98 1.12 2.4 2 4 2s3.02-.88 4-2c.98 1.12 2.4 2 4 2h.05l1.89-6.68c.08-.26.06-.54-.06-.78s-.34-.42-.6-.5L20 10.62V6c0-1.1-.9-2-2-2h-3V1H9v3H6c-1.1 0-2 .9-2 2v4.62l-1.29.42c-.26.08-.48.26-.6.5s-.15.52-.06.78L3.95 19zM6 6h12v3.97L12 8 6 9.97V6z"/>',
  metro:'<path d="M12 2c-4.42 0-8 .5-8 4v9.5C4 17.43 5.57 19 7.5 19L6 20.5v.5h12v-.5L16.5 19c1.93 0 3.5-1.57 3.5-3.5V6c0-3.5-3.58-4-8-4zM7.5 17c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zM11 10H6V7h5v3zm2 0V7h5v3h-5zm3.5 7c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/>',
  bus:'<path d="M4 16c0 .88.39 1.67 1 2.22V20c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h8v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1.78c.61-.55 1-1.34 1-2.22V6c0-3.5-3.58-4-8-4S4 2.5 4 6v10zm3.5 1c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm9 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM18 11H6V6h12v5z"/>',
  rail:'<path d="M12 2c-4 0-8 .5-8 4v9.5C4 17.43 5.57 19 7.5 19L6 20.5v.5h12v-.5L16.5 19c1.93 0 3.5-1.57 3.5-3.5V6c0-3.5-3.58-4-8-4zM7.5 17c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zM11 10H6V6h5v4zm2 0V6h5v4h-5zm3.5 7c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/>',
  taxi:'<path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5H15V3H9v2H6.5c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z"/>'
};
let VIEW_TIME_MODE="now";
let VIEW_TIME_CUSTOM=null;
let SLIDER_BASE_TIME=null;
function getViewTime(){
  if(VIEW_TIME_MODE==="now") return nowGR();
  return VIEW_TIME_CUSTOM ? new Date(VIEW_TIME_CUSTOM) : nowGR();
}
function setViewTime(d, mode="custom"){
  VIEW_TIME_MODE=mode;
  VIEW_TIME_CUSTOM=mode==="custom" ? new Date(d) : null;
  if(mode==="now") SLIDER_BASE_TIME=nowGR();
  else if(!SLIDER_BASE_TIME || Math.abs(new Date(d)-SLIDER_BASE_TIME)>6*60*60*1000) SLIDER_BASE_TIME=new Date(d);
  updateTimePicker();
  const code=typeof CODE!=="undefined"?CODE:null;
  if(code){
    const ap=AIRPORTS[code];
    (ap&&ap.destinations?renderDest:renderAirport)(code);
  }
}
function pickDay(off){
  const now=nowGR();
  const target=nowGR(); target.setHours(0,0,0,0); target.setDate(target.getDate()+off);
  const cur=getViewTime();
  const mins=VIEW_TIME_MODE==="now"?(now.getHours()*60+now.getMinutes()):(cur.getHours()*60+cur.getMinutes());
  target.setMinutes(mins);
  if(off===0 && target<=now){ setViewTime(nowGR(),"now"); return; }
  setViewTime(target,"custom");
}
function ensureTimePicker(){
  if(document.getElementById("time-slider")) return;
  const anchor=document.getElementById("destcards")||document.getElementById("options");
  if(!anchor) return;
  anchor.insertAdjacentHTML("beforebegin",`
    <section class="time-panel" aria-label="Choose departure time">
      <button type="button" class="time-summary" id="time-summary" aria-expanded="false">
        <span class="ts-lead"><span id="ts-word">Leaving</span> <b id="when-label">now</b></span>
        <span class="ts-change"><span id="ts-change-word">change time</span> <span class="chev">▾</span></span>
      </button>
      <div class="time-expand" id="time-expand" hidden>
        <div class="time-actions">
          <button type="button" class="time-btn on" id="time-now">NOW</button>
          <button type="button" class="time-btn" id="time-plus10">+10 MIN</button>
          <button type="button" class="time-btn" id="time-plus20">+20 MIN</button>
        </div>
        <div class="time-slider-wrap">
          <div class="time-day-toggle">
            <button type="button" class="day-btn on" id="time-today">TODAY</button>
            <button type="button" class="day-btn" id="time-tomorrow">TOMORROW</button>
          </div>
          <div class="time-slider-top"><b id="time-slider-value">NOW</b></div>
          <input id="time-slider" class="time-slider" type="range" min="0" max="95" step="1" value="0" aria-label="Choose departure time">
          <div class="time-slider-labels" id="time-slider-labels"></div>
        </div>
        <div class="time-help" id="time-help">Move the slider to see how the fastest option changes.</div>
      </div>
    </section>`);
  document.getElementById("time-now").onclick=()=>{ SLIDER_BASE_TIME=nowGR(); setViewTime(nowGR(),"now"); };
  document.getElementById("time-plus10").onclick=()=>{ const d=new Date(nowGR().getTime()+10*60000); SLIDER_BASE_TIME=new Date(d); setViewTime(d,"custom"); };
  document.getElementById("time-plus20").onclick=()=>{ const d=new Date(nowGR().getTime()+20*60000); SLIDER_BASE_TIME=new Date(d); setViewTime(d,"custom"); };
  document.getElementById("time-summary").onclick=function(){ const panel=document.getElementById("time-expand"); panel.hidden=!panel.hidden; this.classList.toggle("open", !panel.hidden); this.setAttribute("aria-expanded", String(!panel.hidden)); updateTimePicker(); };
  document.getElementById("time-today").onclick=()=>pickDay(0);
  document.getElementById("time-tomorrow").onclick=()=>pickDay(1);
  document.getElementById("time-slider").addEventListener("input",e=>{
    const idx=Number(e.target.value);
    const today0=nowGR(); today0.setHours(0,0,0,0);
    const vd=new Date(getViewTime()); vd.setHours(0,0,0,0);
    let off=Math.round((vd-today0)/86400000); if(off<0)off=0; if(off>1)off=1;
    const target=nowGR(); target.setHours(0,0,0,0); target.setDate(target.getDate()+off); target.setMinutes(idx*15);
    const now=nowGR();
    if(off===0 && Math.abs(target-now)<90000){ setViewTime(nowGR(),"now"); return; }
    setViewTime(target,"custom");
  });
  updateTimePicker();
}
function updateTimePicker(){
  const nowBtn=document.getElementById("time-now"), plus10=document.getElementById("time-plus10"), plus20=document.getElementById("time-plus20"), label=document.getElementById("when-label");
  if(!nowBtn||!label) return;
  const d=getViewTime();
  const selected=selectedLabel(d);
  const now=nowGR();
  const minutesFromNow=Math.round((d-now)/60000);
  label.textContent=VIEW_TIME_MODE==="now"?(JL_LANG==="el"?"τώρα":"now"):selected;
  nowBtn.classList.toggle("on",VIEW_TIME_MODE==="now");
  plus10.classList.toggle("on",VIEW_TIME_MODE==="custom" && Math.abs(minutesFromNow-10)<=1);
  plus20.classList.toggle("on",VIEW_TIME_MODE==="custom" && Math.abs(minutesFromNow-20)<=1);
  nowBtn.textContent=JL_LANG==="el"?"ΤΩΡΑ":"NOW";
  plus10.textContent=JL_LANG==="el"?"+10 ΛΕΠ":"+10 MIN";
  plus20.textContent=JL_LANG==="el"?"+20 ΛΕΠ":"+20 MIN";
  const word=document.getElementById("ts-word"); if(word) word.textContent=JL_LANG==="el"?"Φεύγεις":"Leaving";
  const cw=document.getElementById("ts-change-word"); if(cw) cw.textContent=JL_LANG==="el"?"αλλαγή ώρας":"change time";
  const slider=document.getElementById("time-slider"), sliderValue=document.getElementById("time-slider-value"), labels=document.getElementById("time-slider-labels");
  if(slider&&sliderValue&&labels){
    const today0=nowGR(); today0.setHours(0,0,0,0);
    const vd=new Date(d); vd.setHours(0,0,0,0);
    let off=Math.round((vd-today0)/86400000); if(off<0)off=0; if(off>1)off=1;
    const nowIdx=Math.ceil((now.getHours()*60+now.getMinutes())/15);
    const minIdx=off===0?Math.min(95,nowIdx):0;
    const curIdx=Math.max(minIdx,Math.min(95,Math.round((d.getHours()*60+d.getMinutes())/15)));
    slider.min=String(minIdx); slider.max="95"; slider.step="1"; slider.disabled=false; slider.value=String(curIdx);
    const span=Math.max(1,95-minIdx);
    const ticks=[0,1,2,3,4].map(i=>minIdx+Math.round(span*i/4));
    labels.innerHTML=ticks.map(t=>`<span class="${Math.abs(t-curIdx)<=2?'active':''}">${fmt(t*15)}</span>`).join("");
    const todayBtn=document.getElementById("time-today"), tomBtn=document.getElementById("time-tomorrow");
    if(todayBtn){ todayBtn.classList.toggle("on",off===0); todayBtn.textContent=JL_LANG==="el"?"ΣΗΜΕΡΑ":"TODAY"; }
    if(tomBtn){ tomBtn.classList.toggle("on",off===1); tomBtn.textContent=JL_LANG==="el"?"ΑΥΡΙΟ":"TOMORROW"; }
    const nowMin=now.getHours()*60+now.getMinutes(), dMin=d.getHours()*60+d.getMinutes();
    const isNow=VIEW_TIME_MODE==="now"||(off===0&&Math.abs(dMin-nowMin)<8);
    sliderValue.textContent=isNow?(JL_LANG==="el"?"ΤΩΡΑ":"NOW"):fmt(curIdx*15);
  }
  const help=document.getElementById("time-help"); if(help) help.textContent=VIEW_TIME_MODE==="custom"?(JL_LANG==="el"?"Μετακίνησε τη μπάρα για να δεις πώς αλλάζει η γρηγορότερη επιλογή.":"Move the slider to see how the fastest option changes."):(JL_LANG==="el"?"Οι χρόνοι υπολογίζονται από τώρα. Μετακίνησε τη μπάρα για να δεις πώς αλλάζει η γρηγορότερη επιλογή.":"Times are calculated from now. Move the slider to see how the fastest option changes.");
}
const STEP_SVG={
  walk:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 5.5c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM9.8 8.9 7 23h2.1l1.8-8 2.1 2v6h2v-7.5l-2.1-2 .6-3C14.8 12 16.8 13 19 13v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1L6 8.3V13h2V9.6l1.8-.7z"/></svg>',
  clock:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16zm.5-13H11v6l5.2 3.1.8-1.3-4.5-2.7z"/></svg>'
};
function stepIcon(kind,mode){ if(kind==="walk") return STEP_SVG.walk; if(kind==="wait") return STEP_SVG.clock; return `<svg viewBox="0 0 24 24" fill="currentColor">${MODES[mode]||MODES.bus}</svg>`; }
function modeIcon(m){ return `<svg class="micon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${MODES[m]||""}</svg>`; }

const toMin = t => { const [h,m]=t.split(":").map(Number); return h*60+m; };
const fmt = m => { m=((m%1440)+1440)%1440; const h=Math.floor(m/60),mm=m%60; return String(h).padStart(2,"0")+":"+String(mm).padStart(2,"0"); };
const pad2 = n => String(n).padStart(2,"0");
function localDateInputValue(d){ return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`; }
function dateOnly(d, delta=0){ const x=new Date(d); x.setHours(12,0,0,0); x.setDate(x.getDate()+delta); return x; }
function serviceAvailable(o, date){
  if(!o || !o.serviceRule) return true;
  return o.serviceRule(date);
}
function inSeason(season, d){
  const md=String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
  return season.from<=season.to ? (md>=season.from && md<=season.to) : (md>=season.from || md<=season.to);
}
function schedFor(o, d){
  if(Array.isArray(o.seasons)){ const sz=o.seasons.find(x=>inSeason(x,d)); if(sz && sz.sched) return sz.sched; }
  return o.sched;
}
function isEstimateAt(o, d){
  if(o.est) return true;
  if(Array.isArray(o.seasons)){ const sz=o.seasons.find(x=>inSeason(x,d)); if(sz && sz.est) return true; }
  return false;
}
function scheduleDates(o, baseDate){
  if(!o.sched) return [];
  const out=[];
  for(let day=-1;day<=2;day++){
    const base=dateOnly(baseDate,day);
    const s=schedFor(o, base); if(!s) continue;
    const push=t=>{ const d=new Date(base); d.setHours(0,0,0,0); d.setMinutes(t); out.push(d); };
    if(s.kind==="range"){
      let a=toMin(s.first), b=toMin(s.last); if(b<a)b+=1440;
      for(let t=a;t<=b;t+=s.every) push(t);
    } else if(s.kind==="windows"){
      for(const w of s.windows){
        let a=toMin(w.start), b=toMin(w.end); if(b<=a)b+=1440;
        // end is inclusive unless another window starts exactly there (avoid double-counting the boundary)
        const chained=s.windows.some(w2=>w2!==w && toMin(w2.start)===(b%1440));
        for(let t=a;chained?t<b:t<=b;t+=w.every) push(t);
      }
    } else if(s.kind==="times"){
      let list=s.times;
      if(s.byDay){ const dow=base.getDay(); list=dow===0?(s.byDay.sun||s.byDay.weekday):dow===6?(s.byDay.sat||s.byDay.weekday):s.byDay.weekday; }
      let prev=-1, wrap=0; // a list may run on past midnight: after the clock wraps, times belong to the next day
      for(const t of (list||[])){ const m=toMin(t); if(m<prev) wrap=1440; prev=m; push(m+wrap); }
    }
  }
  const filtered=out.filter(d=>serviceAvailable(o,d));
  return filtered.sort((a,b)=>a-b);
}
function nextTwo(o, atDate){
  if(o.onDemand) return {onDemand:true, until:0, selected:atDate};
  if(!(atDate instanceof Date)) atDate=nowGR();
  const useLive=!o.exact && Math.abs(atDate.getTime()-nowGR().getTime()) < 90000;
  if(useLive && o.route && LIVE[o.route] && LIVE[o.route].deps && LIVE[o.route].deps.length){
    const nowMin=atDate.getHours()*60+atDate.getMinutes();
    const d=LIVE[o.route].deps;
    return {dep1:d[0],dep2:d.length>1?d[1]:d[0],until:Math.max(0,d[0]-nowMin),closed:false,isLive:true,selected:atDate};
  }
  const list=scheduleDates(o,atDate), target=new Date(atDate).setSeconds(0,0);
  const reach=target+walkMinutes(o.walk)*60000;   // only departures you can still catch after walking to the stop
  const next=list.find(d=>d.getTime()>=reach);
  if(!next) return {dep1:null,dep2:null,until:99999,closed:true,isLive:false,selected:atDate};
  const following=list.find(d=>d.getTime()>next.getTime());
  const until=Math.max(0,Math.round((next-target)/60000));
  return {dep1:next.getHours()*60+next.getMinutes(),dep2:following?following.getHours()*60+following.getMinutes():null,until,closed:false,isLive:false,selected:atDate,depDate:next};
}
function selectedLabel(d){
  const now=nowGR();
  if(Math.abs(d.getTime()-now.getTime())<90000) return JL_LANG==="el"?"ΤΩΡΑ":"ASAP";
  const today=nowGR(); today.setHours(0,0,0,0);
  const day=new Date(d); day.setHours(0,0,0,0);
  const diff=Math.round((day-today)/86400000);
  const dayLabel=JL_LANG==="el" ? (diff===0?"ΣΗΜΕΡΑ":diff===1?"ΑΥΡΙΟ":new Intl.DateTimeFormat("el-GR", {weekday:"short",day:"numeric",month:"short"}).format(d).toUpperCase()) : (diff===0?"TODAY":diff===1?"TOMORROW":new Intl.DateTimeFormat([], {weekday:"short",day:"numeric",month:"short"}).format(d).toUpperCase());
  return `${dayLabel} · ${fmt(d.getHours()*60+d.getMinutes())}`;
}
function tripWaitText(r){
  if(r.onDemand) return "on demand";
  if(r.until<=0) return "departing now";
  if(r.until<60) return `wait ${r.until} min`;
  return `wait ${Math.floor(r.until/60)}h ${pad2(r.until%60)}m`;
}

function wayOf(o){
  if(!o.access && !o.walk) return "";
  const w=o.walk
    ? `<button class="walk walk-btn" type="button" onclick="showWalk(this)" data-walk="${encodeURIComponent(o.walk||"")}" data-access="${encodeURIComponent(o.access||"")}" data-ll="${encodeURIComponent(o.ll||"")}" data-to="${encodeURIComponent(o.to||"")}" aria-label="${JL_LANG==="el"?"Εμφάνιση οδηγιών πεζή":"Show walking directions"}">${"🚶 "+tr(o.walk)} <span class="walk-action">${JL_LANG==="el"?"ΟΔΗΓΙΕΣ":"DIRECTIONS"} →</span></button>`
    : "";
  const sep=(o.walk && o.access)?" ":"";
  let loc="";
  if(o.access){ loc=`<span class="access">${tr(o.access)}</span>`; }
  return `<div class="way">${w}${sep}${loc}</div>`;
}

function ensureWalkModal(){
  if(document.getElementById("walk-modal")) return;
  document.body.insertAdjacentHTML("beforeend",`
    <div class="walk-modal" id="walk-modal" hidden>
      <div class="walk-backdrop" data-close-walk></div>
      <section class="walk-sheet" role="dialog" aria-modal="true" aria-labelledby="walk-title">
        <button class="walk-close" type="button" data-close-walk aria-label="${JL_LANG==="el"?"Κλείσιμο":"Close"}">×</button>
        <div class="walk-kicker">${tr("WALK TO DEPARTURE")}</div>
        <h2 id="walk-title">${tr("Departure point")}</h2>
        <div class="walk-route">
          <div class="walk-point"><span class="walk-dot start"></span><div><b id="walk-start">${JL_LANG==="el"?"Αφίξεις αεροδρομίου":"Airport arrivals"}</b><small id="walk-start-detail"></small></div></div>
          <div class="walk-line"></div>
          <div class="walk-point"><span class="walk-dot end"></span><div><b id="walk-end">${tr("Departure point")}</b><small id="walk-time"></small></div></div>
        </div>
        <a class="walk-map" id="walk-map" href="#" target="_blank" rel="noopener">OPEN WALKING DIRECTIONS ↗</a>
      </section>
    </div>`);
  document.querySelectorAll("[data-close-walk]").forEach(el=>el.addEventListener("click",closeWalk));
}
function showWalk(btn){
  ensureWalkModal();
  const m=document.getElementById("walk-modal");
  const walk=decodeURIComponent(btn.dataset.walk||"");
  const access=decodeURIComponent(btn.dataset.access||"");
  const ll=decodeURIComponent(btn.dataset.ll||"");
  const to=decodeURIComponent(btn.dataset.to||"Departure point");
  const ap=(typeof AIRPORTS!=="undefined" && window.location.pathname.includes("/")) ? AIRPORTS[document.body.dataset.airport||""] : null;
  const airportName=(typeof CODE!=="undefined" && AIRPORTS[CODE]) ? AIRPORTS[CODE].name : "Airport";
  document.getElementById("walk-title").textContent=tr(to);
  document.getElementById("walk-start").textContent=tr(airportName)+" "+(JL_LANG==="el"?"αφίξεις":"arrivals");
  document.getElementById("walk-start-detail").textContent=tr(access||"Follow airport signs to the departure point");
  document.getElementById("walk-end").textContent=tr(to);
  document.getElementById("walk-time").textContent=walk;
  const origin=encodeURIComponent(airportName+" arrivals");
  const dest=ll?encodeURIComponent(ll):encodeURIComponent(to);
  document.getElementById("walk-map").textContent=JL_LANG==="el"?"ΑΝΟΙΓΜΑ ΟΔΗΓΙΩΝ ΠΕΖΗ ↗":"OPEN WALKING DIRECTIONS ↗";
  document.getElementById("walk-map").href=`https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}&travelmode=walking`;
  m.hidden=false;
  document.body.classList.add("walk-open");
}
function closeWalk(){
  const m=document.getElementById("walk-modal");
  if(m){m.hidden=true;document.body.classList.remove("walk-open");}
}
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeWalk();});
const BOLT_SVG='<svg width="11" height="11" viewBox="0 0 24 24" fill="var(--white)"><path d="M13 2L4 14h6l-1 8 9-12h-6z"/></svg>';
const APP={ freenow:{cls:"freenow",label:"FREE NOW"}, uber:{cls:"uber",label:"Uber"}, bolt:{cls:"bolt",label:BOLT_SVG+"Bolt"} };
const appBtn = k => { const a=APP[k]; return a?`<span class="appbtn ${a.cls}">${a.label}</span>`:""; };


function upcomingDepartures(o, atDate, count=4){
  if(o.onDemand) return {dates:[], isLive:false};
  if(!(atDate instanceof Date)) atDate=nowGR();
  const useLive=!o.exact && Math.abs(atDate.getTime()-nowGR().getTime()) < 90000;
  if(useLive && o.route && LIVE[o.route]?.deps?.length){
    const base=new Date(atDate); base.setHours(0,0,0,0);
    const dates=LIVE[o.route].deps.map(m=>{
      const d=new Date(base); d.setMinutes(m); return d;
    }).filter(d=>d>=atDate).slice(0,count);
    if(dates.length) return {dates,isLive:true};
  }
  const t0=new Date(atDate).setSeconds(0,0)+walkMinutes(o.walk)*60000;
  const dates=scheduleDates(o,atDate).filter(d=>d>=t0).slice(0,count);
  return {dates,isLive:false};
}
function waitLabel(from, to){
  const mins=Math.max(0,Math.round((to-from)/60000));
  if(mins<=0) return JL_LANG==="el" ? "τώρα" : "now";
  if(mins<60) return JL_LANG==="el" ? `σε ${mins} λ.` : `in ${mins} min`;
  return JL_LANG==="el" ? `σε ${Math.floor(mins/60)}ω ${String(mins%60).padStart(2,"0")}λ` : `in ${Math.floor(mins/60)}h ${String(mins%60).padStart(2,"0")}m`;
}
function departureClockDate(d){
  return fmt(d.getHours()*60+d.getMinutes());
}
function futureDepartureStrip(o, atDate){
  const r=upcomingDepartures(o,atDate,4);
  const rest=r.dates.slice(1,4);
  if(!rest.length) return "";
  const times=rest.map(d=>departureClockDate(d)).join("&nbsp; · &nbsp;");
  const lbl=JL_LANG==="el"?"ΕΠΟΜΕΝΑ":"NEXT";
  const live=r.isLive?`<span class="next-live">${JL_LANG==="el"?"ΖΩΝΤΑΝΑ":"LIVE"}</span>`:"";
  return `<div class="next-line"><span class="lbl">${lbl}</span><b>${times}</b>${live}</div>`;
}

function connNext(c, atDate){
  const r=nextTwo(c,atDate); if(r.dep1==null) return null; return {dep:r.dep1, until:r.until, isLive:r.isLive, closed:r.closed};
}

function arrivalBreakdown(o,r,destinationId){
  const walk=walkMinutes(o.walk);
  const ride=rideMinutes(o,r.depDate||r.selected,destinationId);
  const wait=Math.max(0,Number(r.until)||0);
  return {walk,wait,ride,total:wait+ride};
}
function arrivalClock(o,r,destinationId){
  if(r.closed || r.dep1==null) return null;
  if(r.depDate) return new Date(r.depDate.getTime()+rideMinutes(o,r.depDate,destinationId)*60000);
  const d=r.selected instanceof Date ? new Date(r.selected) : nowGR();
  const dep=new Date(d);
  dep.setHours(0,0,0,0);
  dep.setMinutes(Number(r.dep1));
  if(dep < d && Number(r.until)>0) dep.setDate(dep.getDate()+1);
  const ride=rideMinutes(o,r.selected,destinationId);
  dep.setMinutes(dep.getMinutes()+ride);
  return dep;
}
function arrivalLabel(o,r,destinationId){
  const d=arrivalClock(o,r,destinationId);
  if(!d) return r.closed ? (JL_LANG==='el'?'Κλειστό':'Closed') : '—';
  return fmt(d.getHours()*60+d.getMinutes());
}
function breakdownHtml(o,r,destinationId){
  const b=arrivalBreakdown(o,r,destinationId);
  const labels=JL_LANG==='el'?['περπάτημα','αναμονή','διαδρομή']:['walk','wait','ride'];
  const walkAction=JL_LANG==='el'?'ΟΔΗΓΙΕΣ':'DIRECTIONS';
  const shortAccess=o.accessShort ? tr(o.accessShort) : "";
  const walkMeta=[labels[0],shortAccess,walkAction].filter(Boolean).join(" · ");
  const walkStep=`<button class="journey-step journey-walk-btn" type="button" onclick="showWalk(this)" data-walk="${encodeURIComponent(o.walk||'')}" data-access="${encodeURIComponent(o.access||'')}" data-ll="${encodeURIComponent(o.ll||'')}" data-to="${encodeURIComponent(o.name||'Departure point')}" aria-label="${JL_LANG==='el'?'Εμφάνιση οδηγιών πεζή':'Show walking directions'}"><span class="step-icon">${stepIcon("walk")}</span><b>${b.walk} ${JL_LANG==="el"?"λεπτά":"min"}</b><small>${walkMeta} →</small></button>`;
  return `<div class="journey-breakdown">
    ${walkStep}
    <span class="journey-arrow">›</span>
    <div class="journey-step"><span class="step-icon">${stepIcon("wait")}</span><b>${b.wait} ${JL_LANG==="el"?"λεπτά":"min"}</b><small>${labels[1]}</small></div>
    <span class="journey-arrow">›</span>
    <div class="journey-step"><span class="step-icon">${stepIcon("ride",o.mode)}</span><b>${b.ride} ${JL_LANG==="el"?"λεπτά":"min"}</b><small>${labels[2]}</small></div>
  </div>`;
}
function taxiArrivalHtml(o,r){
  const journey=durationMinutes(effectiveJourney(o,r.selected));
  const low=Math.max(1,journey);
  const high=Math.max(low,Math.round(low*1.6));
  const price=o.price||'';
  return `<div class="taxi-summary"><div><div class="arrival-label">${JL_LANG==='el'?'ΑΦΙΞΗ':'ARRIVAL'}</div><div class="arrival-time">${fmt((nowGR()).getHours()*60+(nowGR()).getMinutes()+low)} – ${fmt((nowGR()).getHours()*60+(nowGR()).getMinutes()+high)} <span>~${low}–${high} ${JL_LANG==="el"?"λεπτά συνολικά":"min total"}</span></div><div class="arrival-sub">${JL_LANG==='el'?'Πόρτα-πόρτα':'Door-to-door'}</div></div><div class="taxi-price">${price}</div></div>`;
}
function taxiNow(o,d){
  const dt=d instanceof Date ? d : nowGR();
  const h=dt.getHours();
  const ns=(o.nightStart!=null)?o.nightStart:0, ne=(o.nightEnd!=null)?o.nightEnd:5;
  const night = ns<ne ? (h>=ns && h<ne) : (h>=ns || h<ne);
  return {fare: night?o.fareNight:o.fareDay, night};
}
function optMatch(o){ return (typeof AIRPORTS!=="undefined" && AIRPORTS[CODE] && AIRPORTS[CODE].options) ? AIRPORTS[CODE].options.find(x=>x.mode===o.mode && (x.route===o.route || (!x.route&&!o.route))) : null; }
function walkLink(o){
  if(!o.walk) return "";
  const T=(el,en)=>JL_LANG==="el"?el:en;
  const airportName=(typeof AIRPORTS!=="undefined" && AIRPORTS[CODE])?AIRPORTS[CODE].name:"Airport";
  const origin=encodeURIComponent(airportName+" arrivals");
  const dest=o.ll?encodeURIComponent(o.ll):encodeURIComponent(o.to||o.name||"");
  const href=`https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}&travelmode=walking`;
  const access=o.access?`<small>${tr(o.access)}</small>`:"";
  return `<a class="walk" href="${href}" target="_blank" rel="noopener"><span class="wic">${STEP_SVG.walk}</span><span class="wtx"><b>${tr(o.walk)}</b>${access}</span><span class="go">${T("ΟΔΗΓΙΕΣ","DIRECTIONS")} ↗</span></a>`;
}
function boardingNoun(mode){
  const T=(el,en)=>JL_LANG==="el"?el:en;
  if(mode==="metro"||mode==="rail") return T("ως την αποβάθρα","to the platform");
  if(mode==="bus") return T("ως τη στάση","to the stop");
  return T("ως το σημείο επιβίβασης","to the boarding point");
}
function walkDir(o){
  if(!o.walk) return "";
  const T=(el,en)=>JL_LANG==="el"?el:en;
  const airportName=(typeof AIRPORTS!=="undefined" && AIRPORTS[CODE])?AIRPORTS[CODE].name:"Airport";
  const origin=encodeURIComponent(airportName+" arrivals");
  const dest=o.ll?encodeURIComponent(o.ll):encodeURIComponent(o.to||o.name||"");
  const href=`https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}&travelmode=walking`;
  return `<a class="stepdir" href="${href}" target="_blank" rel="noopener">${T("Οδηγίες","Directions")} ↗</a>`;
}
function stopLink(o,label){
  if(o.startPin && o.ll){
    const T=(el,en)=>JL_LANG==="el"?el:en;
    const href=`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.ll)}`;
    return `<a class="stepdir" href="${href}" target="_blank" rel="noopener">${label||T("Αφετηρία","Start point")} ↗</a>`;
  }
  return walkDir(o);
}
function optionBody(o,e,r,opts={}){
  const dm=optMatch(o);
  o={...o, walk:o.walk||dm?.walk, access:o.access||dm?.access, ll:o.ll||dm?.ll, payment:o.payment||dm?.payment, apps:o.apps||dm?.apps};
  const T=(el,en)=>JL_LANG==="el"?el:en;
  const minW=T("λεπτά","min");
  const note=e.note?`<div class="note-plain">${tr(e.note)}</div>`:"";
  if(r.onDemand || o.mode==="taxi"){
    let taxiInfo="";
    if(o.fareDay){
      const base=(r.selected instanceof Date)?r.selected:nowGR();
      const jmin=(durationMinutes(o.journey)||40)+walkMinutes(o.walk);
      const arr=new Date(base.getTime()+jmin*60000);
      const tn=taxiNow(o,arr);
      const arrHM=fmt(arr.getHours()*60+arr.getMinutes());
      const fareLbl=tn.night?T("νυχτερινή χρέωση","night fare"):T("ημερήσια χρέωση","day fare");
      const approx=(o.est&&!/^~/.test(String(o.fareDay)))?T("περίπου ","approx "):"";
      const metered=o.est?T(" · με μετρητή","· metered"):"";
      taxiInfo=`<div class="taxi-fare"><div class="tf-now">${T("Χρέωση","Fare")}: <b>${tn.fare}</b> <span>${fareLbl} · ${T("άφιξη","arrive")} ~${arrHM}</span></div><div class="tf-all">${approx}${o.fareDay} ${T("μέρα","day")} · ${o.fareNight} ${T("νύχτα","night")} 00:00–05:00 — ${T("με βάση την ώρα άφιξης","by arrival time")} ${metered}</div></div>`;
    }
    const apps=o.apps?`<div class="alsoapps"><span>${tr("Apps available:")}</span> ${o.apps.map(appBtn).join("")}</div>`:"";
    const avail=`<div class="avail">${T("Διαθέσιμο","Available")} <b>${T("τώρα","now")}</b> · ${T("κατόπιν ζήτησης","on demand")}</div>`;
    return `${avail}${taxiInfo}${apps}${note}${sourceLine(o)}`;
  }
  const est=(isEstimateAt(o,r.selected)||r.isLive)?"~":"";
  let inTxt,cls;
  if(r.closed){inTxt=T("δεν λειτουργεί τώρα","service closed");cls="closed";}
  else if(r.until<=0){inTxt=T("τώρα","now");cls="soon";}
  else if(r.until<60){inTxt=T(`σε ${r.until} λεπτά`,`in ${r.until} min`);cls=r.until<20?"soon":"wait";}
  else {inTxt=T(`σε ${Math.floor(r.until/60)}ω ${String(r.until%60).padStart(2,"0")}λ`,`in ${Math.floor(r.until/60)}h ${String(r.until%60).padStart(2,"0")}m`);cls="wait";}
  const badge=r.isLive?`<span class="live"><span class="pulse"></span>${T("ΖΩΝΤΑΝΑ","LIVE")}</span>`:"";
  const liveDeps=(o.exact&&o.route&&VIEW_TIME_MODE==="now"&&LIVE[o.route]&&LIVE[o.route].deps)||null, nowM=nowGR().getHours()*60+nowGR().getMinutes();
  const liveNext=liveDeps?liveDeps.map(m=>m-nowM).find(m=>m>=0):null;
  const liveNote=liveNext!=null?`<div class="live-note"><span class="live"><span class="pulse"></span>${T("ΖΩΝΤΑΝΑ","LIVE")}</span> ${T(`Λεωφορείο της γραμμής φτάνει στο αεροδρόμιο σε ${liveNext}′ (ΟΑΣΑ)`,`A bus on this line reaches the airport in ${liveNext}′ (OASA)`)}</div>`:"";
  const fareBig=o.price?`<span class="hdiv"></span><span class="hfare">${o.price}</span>`:"";
  const hero=`<div class="hero"><span class="clock ${r.closed?'closed':''}">${est}${fmt(r.dep1)}</span>${fareBig}</div><div class="meta"><span class="in ${cls}">${inTxt}</span>${badge}</div>`;
  const bd=arrivalBreakdown(o,r,e.destinationId);
  const arrD=arrivalClock(o,r,e.destinationId);
  const destName=tr(e.to).replace(/\s+[—–-]\s+(direct|απευθείας)\s*$/i,"");
  let arriveLine="";
  if(arrD){
    let cmp="";
    if(opts.laterThan>0){ const ln=opts.laterName?T(` από ${opts.laterName}`,` than ${opts.laterName}`):""; cmp=` · <span class="vs">${T(`${opts.laterThan} ${opts.laterThan===1?"λεπτό":"λεπτά"} αργότερα${ln}`,`${opts.laterThan} min later${ln}`)}</span>`; }
    const destIn=o.name?((e.walkAfter&&e.destTitle)?tr(e.destTitle):destName)+" ":"";
    arriveLine=`<div class="arrive">${T("Άφιξη","Arrive")} <b>${destIn}${isEstimateAt(o,r.depDate||r.selected)?"~":""}${fmt(arrD.getHours()*60+arrD.getMinutes())}</b> · <b>${durText(bd.total)}</b> ${T("συνολικά, μαζί με την αναμονή","in total, waiting included")}${cmp}</div>`;
  }
  const board=boardingNoun(o.mode);
  const walkStep=o.walk?`<div class="step"><span class="sic">${STEP_SVG.walk}</span><div class="stx"><b>${tr(o.walk)} ${board}</b>${o.access?` · ${tr(o.access)}`:""}</div>${stopLink(o)}</div>`:"";
  const payment=o.payment?tr(o.payment):"";
  const howTxt=e.how?tr(e.how):"";
  const rideStep=`<div class="step"><span class="sic">${modeIcon(o.mode)}</span><div class="stx"><b>${bd.ride} ${minW} ${T("διαδρομή","ride")}</b>${payment?` · ${payment}`:""}${howTxt?`<div class="how">${howTxt}</div>`:""}</div></div>`;
  const steps=`<div class="steps">${walkStep}${rideStep}</div>`;
  const next=futureDepartureStrip(o,r.selected);
  const saver=o.saver?`<div class="saver">${tr(o.saver)}</div>`:"";
  return `${hero}${liveNote}${arriveLine}${steps}${next}${saver}${note}${sourceLine(o)}`;
}

/* 75 → "75 λεπτά", 702 → "11ω 42λ" */
function durText(m){ m=Math.round(m); const el=JL_LANG==="el"; return m<100?`${m} ${el?"λεπτά":"min"}`:(el?`${Math.floor(m/60)}ω ${pad2(m%60)}λ`:`${Math.floor(m/60)}h ${pad2(m%60)}m`); }
function sourceLine(o){
  const T=(el,en)=>JL_LANG==="el"?el:en;
  // verified options carry no footer line (the disclaimer covers it); only estimates are flagged
  if(o.checked){ const seasonalEst=isEstimateAt(o,getViewTime()); return seasonalEst?`<div class="src src-est">${T("Οι χειμερινές ώρες είναι εκτίμηση","Winter times are an estimate")}</div>`:""; }
  if(o.est) return `<div class="src src-est">${T("Εκτίμηση από δημοσιευμένα δρομολόγια — μη επαληθευμένο επιτόπου","Estimate from published timetables — not verified on site")}</div>`;
  return "";
}
function destCard(o,e,r,opts={}){
  const isFastest=!!opts.fastest, isCheapest=!!opts.cheapest;
  const T=(el,en)=>JL_LANG==="el"?el:en;
  let tags=[];
  const fastLbl=T("Γρηγορότερο ΜΜΜ","Fastest transit");   // public transport only: a taxi can be faster
  if(isFastest){ tags.push(`<span class="rtag rtag-fast">${fastLbl}</span>`); if(isCheapest) tags.push(`<span class="rtag rtag-cheap">${T("Φθηνότερο","Cheapest")}</span>`); }
  else if(isCheapest){
    tags.push(`<span class="rtag rtag-cheap">${T("Φθηνότερο","Cheapest")}</span>`);
    if(opts.saves) tags.push(`<span class="rtag-meta">${T(`€${opts.saves} λιγότερα`,`€${opts.saves} less`)}</span>`);
  }
  const tagcol=tags.length?`<div class="tagcol">${tags.join("")}</div>`:"";
  const isTaxi=o.mode==="taxi"||r.onDemand;
  const destName=tr(e.to).replace(/\s+[—–-]\s+(direct|απευθείας)\s*$/i,"");
  const svc=o.name?tr(o.name):null;
  const nameHtml=isTaxi?(svc||destName):(svc?`${svc} <span class="dir"><span class="arw">→</span> ${destName}</span>`:destName);
  const opHtml=(!isTaxi && o.op)?`<div class="op">${tr(o.op)}</div>`:"";
  return `<div class="card b-card${(isFastest||opts.solo)?' fast':''}${(isCheapest&&!isFastest)?' cheap':''}${isTaxi?' taxi':''}"${e.key?` id="${rkId(e.key)}"`:""}><div class="headline"><div class="mi">${modeIcon(o.mode)}</div><div class="hmain"><h2>${nameHtml}</h2>${opHtml}</div>${tagcol}</div>${optionBody(o,e,r,opts)}${routeExtras(e,o,r)}</div>`;
}
const DESTSEL={};
function priceNum(p){ if(p==null) return null; const m=String(p).replace(",",".").match(/\d+(?:\.\d+)?/); return m?parseFloat(m[0]):null; }
let ALT_OPEN=true;
const ALT_ROWS_OPEN=new Set();
function altRow(row){
  const o=row.o, e=row.e, r=row.r;
  const T=(el,en)=>JL_LANG==="el"?el:en;
  const destName=tr(e.to).replace(/\s+[—–-]\s+(direct|απευθείας)\s*$/i,"");
  const isTaxi=o.mode==="taxi"||r.onDemand;
  const svc=o.name?tr(o.name):null;
  const nameHtml=isTaxi?(svc||destName):(svc?`${svc} <span class="dir"><span class="arw">→</span> ${destName}</span>`:destName);
  let summary;
  if(isTaxi){ const ta=new Date((r.selected||nowGR()).getTime()+totalTripMinutes(o,r,e.destinationId)*60000); summary=`${T("κατόπιν ζήτησης","on demand")} · ${T("άφιξη","arrive")} ~${fmt(ta.getHours()*60+ta.getMinutes())}`; }
  else if(r.closed){ summary=T("δεν λειτουργεί τώρα","not running now"); }
  else { const arrD=arrivalClock(o,r,e.destinationId); const est=(isEstimateAt(o,r.selected)||r.isLive)?"~":""; const arr=arrD?` · ${T("άφιξη","arrive")} ~${fmt(arrD.getHours()*60+arrD.getMinutes())}`:""; const rel=r.until<=0?T("τώρα","now"):(r.until<60?T(`σε ${r.until} λεπτά`,`in ${r.until} min`):T(`σε ${Math.floor(r.until/60)}ω${String(r.until%60).padStart(2,"0")}`,`in ${Math.floor(r.until/60)}h${String(r.until%60).padStart(2,"0")}`)); summary=`<b class="tm">${est}${fmt(r.dep1)}</b> ${rel}${arr}`; }
  const open=ALT_ROWS_OPEN.has(o.name);
  const more=`<span class="alt-more">${open?T("Λιγότερα","Less"):T("Λεπτομέρειες","Details")} <span class="alt-chev">▾</span></span>`;
  return `<div class="alt-item${open?' open':''}"${e.key?` id="${rkId(e.key)}"`:""}><button class="alt-row" type="button" data-alt="${encodeURIComponent(o.name||"")}" aria-expanded="${open}"><div class="mi">${modeIcon(o.mode)}</div><div class="an"><b>${nameHtml}</b><span>${(!isTaxi&&!r.closed&&r.isLive)?'<span class="pulse"></span>':''}${summary}</span></div><div class="ap">${o.price||""}${more}</div></button><div class="alt-detail"${open?"":" hidden"}>${optionBody(o,e,r)}${routeExtras(e,o,r)}</div></div>`;
}
function altSection(rest){
  if(!rest||!rest.length) return "";
  const lbl=JL_LANG==="el"?"Άλλοι τρόποι":"Other ways";
  return `<button class="alt-toggle${ALT_OPEN?' open':''}" id="alt-toggle" type="button" aria-expanded="${ALT_OPEN}"><span>${lbl} · ${rest.length}</span><span class="chev">▾</span></button><div class="alt-list" id="alt-list"${ALT_OPEN?"":" hidden"}>${rest.map(altRow).join("")}</div>`;
}
function wireAltToggle(){
  const t=document.getElementById("alt-toggle");
  if(t) t.onclick=function(){ ALT_OPEN=!ALT_OPEN; const l=document.getElementById("alt-list"); if(l) l.hidden=!ALT_OPEN; this.classList.toggle("open",ALT_OPEN); this.setAttribute("aria-expanded",String(ALT_OPEN)); };
  document.querySelectorAll(".alt-row").forEach(function(btn){
    btn.onclick=function(){
      const name=decodeURIComponent(this.dataset.alt||"");
      const item=this.closest(".alt-item"); if(!item) return;
      const det=item.querySelector(".alt-detail");
      const open=!item.classList.contains("open");
      item.classList.toggle("open",open); if(det) det.hidden=!open; this.setAttribute("aria-expanded",String(open));
      if(open) ALT_ROWS_OPEN.add(name); else ALT_ROWS_OPEN.delete(name);
    };
  });
}
function renderDest(code){
  const ap=AIRPORTS[code]; if(!ap||!ap.destinations) return;
  const box=document.getElementById("destcards"); if(!box) return;
  if(!DESTSEL[code]) DESTSEL[code]=ap.destinations[0].id;
  const cur=ap.destinations.find(x=>x.id===DESTSEL[code])||ap.destinations[0];
  const at=getViewTime();
  const chips=document.getElementById("chips");
  if(chips){ chips.innerHTML=ap.destinations.map(x=>`<button class="chip ${x.id===cur.id?'on':''}" data-id="${x.id}">${tr(x.label)}</button>`).join("");
    chips.querySelectorAll(".chip").forEach(b=>b.onclick=()=>{DESTSEL[code]=b.dataset.id;renderDest(code);}); }
  const dt=document.getElementById("desttitle"); if(dt) dt.textContent=tr(cur.title);
  const pin=cur.pin?cur.pin.split(",").map(Number):null;
  const routeRows=cur.routes.map((e,i)=>{let o=ap.routes[e.k]; if(!o) return null; if(e.walkAfter) o={...o,walkAfter:e.walkAfter}; e={...e,destinationId:e.jd||cur.id,destTitle:cur.title,key:cur.id+"-"+i}; const r=nextTwo(o,at); r.total=totalTripMinutes(o,r,e.destinationId); if(pin) e._legs=geoFor(e,o,pin,r.depDate||r.selected||at); return {e,o,r};}).filter(Boolean);
  const ranked=routeRows.sort((a,b)=>{
    const at=a.o.mode==="taxi", bt=b.o.mode==="taxi";
    if(at!==bt) return at?1:-1;
    return a.r.total-b.r.total;
  });
  const fastest=ranked.find(row=>row.o.mode!=="taxi" && !row.e.alt && Number.isFinite(row.r.total));
  const lead=fastest||ranked[0];
  if(!lead){ box.innerHTML=""; return; }
  const payable=ranked.filter(row=>row.o.mode!=="taxi" && !row.e.alt && Number.isFinite(row.r.total) && priceNum(row.o.price)!=null);
  const cheapest=payable.slice().sort((a,b)=>(priceNum(a.o.price)-priceNum(b.o.price))||(a.r.total-b.r.total))[0];
  const CHEAP_MAX_GAP=45;
  const showCheap=fastest && cheapest && cheapest!==fastest && (cheapest.r.total-fastest.r.total)<=CHEAP_MAX_GAP;
  const leads=showCheap?[fastest,cheapest]:[lead];
  const rest=ranked.filter(row=>!leads.includes(row));
  const fArr=fastest?arrivalClock(fastest.o,fastest.r,fastest.e.destinationId):null;
  box.innerHTML=leads.map(row=>{
    const only=payable.length<2; const opts={fastest:!only&&row===fastest,cheapest:!only&&row===cheapest,solo:only&&row===fastest};
    if(row===cheapest && row!==fastest){
      const pf=priceNum(fastest.o.price), pc=priceNum(row.o.price);
      if(pf!=null && pc!=null){ opts.saves=(pf-pc).toFixed(2).replace(/\.00$/,""); if(JL_LANG==="el") opts.saves=opts.saves.replace(".",","); }
      const cArr=arrivalClock(row.o,row.r,row.e.destinationId);
      opts.laterThan=(fArr&&cArr)?Math.max(0,Math.round((cArr-fArr)/60000)):0;
      opts.laterName=fastest.o.name?tr(fastest.o.name):(fastest.o.to?tr(fastest.o.to):"");
    }
    return destCard(row.o,row.e,row.r,opts);
  }).join("")+altSection(rest);
  wireAltToggle();
  wireRouteExtras(code);
  renderRouteMap(code,cur,[...leads,...rest]);
}

function effectiveJourney(o, atDate, destinationId){
  if(!o) return "";
  const d=atDate instanceof Date ? atDate : nowGR();
  let base=null;
  if(destinationId && o.journeyByDestination && o.journeyByDestination[destinationId]!=null) base=o.journeyByDestination[destinationId];
  if(Array.isArray(o.journeyBands)){
    const h=d.getHours()+d.getMinutes()/60, we=d.getDay()===0||d.getDay()===6;
    const band=(we&&o.journeyBandsWe||o.journeyBands).find(b=>h>=b.from && h<b.to);
    if(band){
      // bands describe the default (centre) journey; scale destination-specific journeys by the same traffic factor
      const ref=durationMinutes(o.journey)||band.mins;
      const mins=base!=null ? Math.round(base*band.mins/ref) : band.mins;
      return "~"+mins+" min";
    }
  }
  if(base!=null) return "~"+base+" min";
  return o.journey || "";
}

function rideMinutes(o, atDate, destinationId){ return durationMinutes(effectiveJourney(o, atDate, destinationId)) + (Number(o.walkAfter)||0); }
function durationMinutes(text){
  if(!text) return 0;
  const nums=(String(text).match(/\d+(?:\.\d+)?/g)||[]).map(Number);
  if(!nums.length) return 0;
  if(nums.length===1) return nums[0];
  return nums.reduce((a,b)=>a+b,0)/nums.length;
}
function walkMinutes(text){ return durationMinutes(text); }
function totalTripMinutes(o, r, destinationId){
  if(r.onDemand) return walkMinutes(o.walk) + rideMinutes(o, r.selected, destinationId);
  if(r.closed) return Infinity;
  return Math.max(0,r.until) + rideMinutes(o, r.depDate||r.selected, destinationId);   // the walk happens during the wait, never add it
}
function renderAirport(code){
  const ap=AIRPORTS[code]; if(!ap) return;
  const at=getViewTime();
  const rows=ap.options.map(o=>{
    const r={o, ...nextTwo(o, at)};
    r.total=totalTripMinutes(o,r);
    return r;
  });
  rows.sort((a,b)=>{
    const at=a.o.mode==="taxi", bt=b.o.mode==="taxi";
    if(at!==bt) return at?1:-1;
    return a.total-b.total;
  });
  const fastest=rows.find(r=>r.o.mode!=="taxi" && Number.isFinite(r.total));
  rows.forEach(r=>{r.fastest=!!fastest && r===fastest; r.relegated=r.o.mode==="taxi";});
  const pub=rows.filter(r=>r.o.mode!=="taxi").length;
  document.getElementById("options").innerHTML=rows.map((r)=>{const o=r.o; const e={to:o.to,note:o.note,destinationId:null}; const opts=(pub>1)?{fastest:r===fastest}:{solo:r.o.mode!=="taxi"}; return destCard(o,e,r,opts);}).join("");
  const cc=document.getElementById("conns");
  if(cc) cc.innerHTML=(ap.connections&&ap.connections.length)?`<div class="conns-h">${JL_LANG==="el"?"Άλλες συνδέσεις από":"Other connections from"} ${code}</div>`+ap.connections.map(c=>{
    const r=connNext(c,at); let t="";
    if(r){ const est=(c.est||r.isLive)?"~":""; const rel=r.closed?(JL_LANG==="el"?"πρώτο ":"first ")+fmt(r.dep):(r.until<=0?(JL_LANG==="el"?"τώρα":"now"):(r.until<60?(JL_LANG==="el"?`σε ${r.until} λεπτά`:`in ${r.until}m`):(JL_LANG==="el"?`σε ${Math.floor(r.until/60)}ώ${String(r.until%60).padStart(2,"0")}`:`in ${Math.floor(r.until/60)}h${String(r.until%60).padStart(2,"0")}`)));
      t=`<div class="conn-t"><div class="ct ${r.isLive?'live':''}">${est}${fmt(r.dep)}</div><div class="cs">${r.isLive?'live · ':''}${rel}</div></div>`; }
    return `<div class="conn"><div class="conn-ic">${modeIcon(c.icon)}</div><div class="conn-b"><b>${tr(c.to)}</b><span>${tr(c.sub)}</span></div>${t}</div>`;
  }).join(""):"";
  const sub=document.getElementById("sub");
  if(sub){ const nn=ap.options.length; sub.innerHTML=JL_LANG==="el"?`<b>${nn}</b> ${nn===1?"διαδρομή":"διαδρομές"} από <b>${tr(ap.name)}</b> · ${tr(ap.city)} · <b>${selectedLabel(at)}</b>`+(nn>1?` — ${tr("FASTEST").toLowerCase()} πρώτη`:``):`<b>${nn}</b> way${nn>1?"s":""} from <b>${ap.name}</b> · ${ap.city} · <b>${selectedLabel(at)}</b>`+(nn>1?` — fastest first`:``); }
}
async function loadLive(code){
  const ap=AIRPORTS[code]; if(!ap) return;
  const needs=ap.destinations||ap.options.some(o=>o.route)||(ap.connections&&ap.connections.some(c=>c.route)); if(!needs) return;
  try{ const r=await fetch("/api/airport",{cache:"no-store"}); if(!r.ok) return; const j=await r.json(); const d=nowGR(),base=d.getHours()*60+d.getMinutes(); const lines=j.lines||{};
    for(const k of LIVE_LINES){ const mins=lines[k]; if(Array.isArray(mins)&&mins.length) LIVE[k]={deps:mins.map(m=>base+m),ts:nowGR().getTime()}; else delete LIVE[k]; } }catch(e){}
  (ap.destinations?renderDest:renderAirport)(code);
}
/* Boarding stops per line for the city → airport page. Bus rows: [OASA stop code, name EL, name EN, lat,lng, fraction of route]
   (OASA telematics routes 2051/3028/5675, Sep 2026; fraction → ~minutes via ride time). Rail rows: [id, EL, EN, lat,lng, minutes after origin] (approx). */
const RV_STOPS={
  x95:[["10361","ΣΥΝΤΑΓΜΑ","SYNTAGMA","37.97491,23.73488",0],["60589","ΒΥΖΑΝΤΙΝΟ ΜΟΥΣΕΙΟ - ΡΗΓΙΛΛΗΣ","BYZANTINE MUSEUM","37.97554,23.74439",0.029],["61558","ΔΡΟΜΕΑΣ","DROMEAS","37.97703,23.75073",0.046],["60591","ΙΛΙΣΙΑ","ILISIA","37.97849,23.75273",0.054],["61025","ΠΛ. ΜΑΒΙΛΗ","PL. MAVILI","37.98224,23.75660",0.074],["60677","ΓΑΛΑΞΙΑΣ","GALAXIAS","37.98512,23.76134",0.091],["60771","ΖΑΓΟΡΑ","ZAGORA","37.98774,23.76739",0.112],["60680","ΣΧΟΛΗ ΑΣΤΥΝΟΜΙΑΣ","POLICE SCHOOL","37.99085,23.77152",0.128],["710002","ΣΤ. ΕΘΝ. ΑΜΥΝΑ","ETHNIKI AMYNA METRO","37.99923,23.78491",0.177],["490006","7η ΧΟΛΑΡΓΟΥ","7TH CHOLARGOU","38.00756,23.80241",0.236],["30413","ΣΤ. ΝΟΜΙΣΜΑΤΟΚΟΠΕΙΟ","NOMISMATOKOPIO METRO","38.00966,23.80731",0.243],["30005","ΠΛ. ΑΓ. ΠΑΡΑΣΚΕΥΗΣ","PL. AG. PARASKEVIS","38.01342,23.82075",0.291],["560003","ΠΑΝΑΓΙΤΣΑ","PANAGITSA","38.00897,23.85241",0.385],["800011","ΠΥΡΓΟΣ","PYRGOS","38.00623,23.86518",0.425],["390011","ΣΕΑ","SEA SERVICE AREA","37.97161,23.87800",0.571],["390004","ΑΤΤΙΚΕΣ ΔΙΑΔΡΟΜΕΣ","ATTIKES DIADROMES","37.95570,23.88570",0.636]],
  x96:[["10277","ΠΕΙΡΑΙΑΣ ΔΡΑΠΕΤΣΩΝΑ","PIRAEUS PORT, GATE E1","37.94266,23.62349",0.012],["400158","ΑΓ. ΔΙΟΝΥΣΙΟΣ","AG. DIONYSIOS","37.94910,23.63715",0.05],["400040","ΣΤ.ΜΕΤΡΟ ΠΕΙΡΑΙΑΣ","PIRAEUS METRO","37.94799,23.64207",0.064],["400298","ΠΛ. ΚΑΡΑΙΣΚΑΚΗ","PL. KARAISKAKI","37.94566,23.64208",0.069],["400299","ΑΓ. ΣΠΥΡΙΔΩΝΑΣ","AG. SPYRIDONAS","37.94402,23.64358",0.074],["400504","ΠΛ. ΤΕΡΨΙΘΕΑΣ","PL. TERPSITHEAS","37.94000,23.64497",0.084],["400028","ΥΠΟΥΡΓΕΙΟ","YPOURGIO","37.94093,23.64999",0.096],["400058","ΒΕΝΙΖΕΛΟΥ","VENIZELOU","37.94266,23.65149",0.111],["400073","ΤΖΑΒΕΛΛΑ","TZAVELLA","37.94339,23.65694",0.123],["400075","ΗΣΑΠ Ν. ΦΑΛΗΡΟΥ","NEO FALIRO METRO","37.94459,23.66714",0.142],["320021","ΓΥΜΝΑΣΙΟ","GYMNASIO","37.94440,23.67648",0.165],["240011","ΤΖΙΤΖΙΦΙΕΣ","TZITZIFIES","37.94184,23.68622",0.179],["380106","ΑΓ. ΣΚΕΠΗ","AG. SKEPI","37.93397,23.69386",0.209],["380050","ΦΛΟΙΣΒΟΣ","FLOISVOS","37.92402,23.69220",0.248],["380051","ΠΑΛΜΥΡΑ","PALMYRA","37.92286,23.69348",0.252],["380054","ΕΔΕΜ","EDEM","37.91849,23.70080",0.272],["80002","1η ΚΑΛΑΜΑΚΙΟΥ","1ST KALAMAKIOU","37.91496,23.70691",0.289],["80004","3η ΚΑΛΑΜΑΚΙΟΥ","3RD KALAMAKIOU","37.90979,23.71275",0.3],["80006","5η ΚΑΛΑΜΑΚΙΟΥ","5TH KALAMAKIOU","37.90538,23.71794",0.323],["590002","1η ΑΓ. ΚΟΣΜΑ","1ST AG. KOSMA","37.89548,23.72086",0.348],["590009","2η ΕΛΛΗΝΙΚΟΥ","2ND ELLINIKOU","37.88485,23.72708",0.384],["590011","4η ΕΛΛΗΝΙΚΟΥ","4TH ELLINIKOU","37.88070,23.72976",0.384],["590057","ΚΟΛΛΕΓΙΟ","KOLLEGIO","37.87758,23.73106",0.396],["160159","ΔΙΚΗΓΟΡΙΚΑ","DIKIGORIKA","37.87483,23.73342",0.398],["160160","2η ΓΛΥΦΑΔΑΣ","2ND GLYFADAS","37.87259,23.73590",0.398],["160161","3η ΓΛΥΦΑΔΑΣ","3RD GLYFADAS","37.87089,23.73788",0.398],["160163","5η ΓΛΥΦΑΔΑΣ","5TH GLYFADAS","37.86691,23.74227",0.444],["160346","6η ΓΛΥΦΑΔΑΣ","6TH GLYFADAS","37.86610,23.74314",0.444],["160165","ΠΛ.ΓΛΥΦΑΔΑΣ","PL. GLYFADAS","37.86329,23.74629",0.444],["160166","ΑΝΤΩΝΟΠΟΥΛΟΥ","ANTONOPOULOU","37.86001,23.75074",0.451],["160168","ΑΣΤΕΡΙΑ","ASTERIA","37.85661,23.75167",0.455],["530001","ΠΙΚΠΑ","PIKPA","37.85337,23.75161",0.468],["530002","Α ΠΛΑΖ ΒΟΥΛΑΣ","VOULA A BEACH","37.85017,23.75246",0.483],["530003","ΝΟΣΟΚΟΜΕΙΟ","HOSPITAL","37.84705,23.75337",0.485],["530006","ΓΑΛΗΝΗ","GALINI","37.83748,23.76408",0.516],["530042","ΠΗΓΑΔΑΚΙΑ","PIGADAKIA","37.83340,23.77349",0.537],["520018","ΔΙΛΟΦΟ","DILOFO","37.83497,23.79064",0.573],["520037","ΕΚΚΛΗΣΙΑ","EKKLISIA","37.83361,23.80092",0.597],["520045","ΣΧ. ΕΥΕΛΠΙΔΩΝ","EVELPIDON SCHOOL","37.84039,23.81457",0.647],["290028","ΨΗΛΟΚΟΡΥΦΗ","PSILOKORYFI","37.85835,23.84124",0.699],["290030","ΖΗΝΩΝΟΣ","ZINONOS","37.88187,23.87419",0.788],["290151","ΔΙΑΣΤΑΥΡΩΣΗ ΚΟΡΩΠΙΟΥ","KOROPI JUNCTION","37.89119,23.88230",0.816]],
  x93:[["10162","ΣΤ. ΥΠΕΡΑΣΤΙΚΩΝ ΛΕΩΦΟΡΕΙΩΝ ΚΗΦΙΣΟΥ","KIFISOS COACH STATION","37.99766,23.69920",0.001],["60930","ΚΟΛΟΚΥΝΘΟΥΣ","KOLOKYNTHOUS","38.00168,23.70591",0.025],["60889","ΡΟΣΙΝΙΟΛ","ROSINIOL","38.00772,23.71453",0.053],["60131","ΣΤ. ΥΠΕΡ/ΚΩΝ ΛΙΟΣΙΩΝ","LIOSION COACH STATION","38.01026,23.72111",0.101],["350020","ΚΟΜΒΟΣ ΝΕΑΣ ΦΙΛΑΔΕΛΦΕΙΑΣ","NEA FILADELFIA JUNCTION","38.04883,23.74180",0.228],["90051","ΚΗΦΙΣΙΑΣ","KIFISIAS","38.04151,23.80301",0.386],["390011","ΣΕΑ","SEA SERVICE AREA","37.97161,23.87800",0.674],["390004","ΑΤΤΙΚΕΣ ΔΙΑΔΡΟΜΕΣ","ATTIKES DIADROMES","37.95570,23.88570",0.715]],
  m3_syn:[["M3-SYN","ΣΥΝΤΑΓΜΑ","SYNTAGMA","37.97555,23.73525",0],["M3-EVA","ΕΥΑΓΓΕΛΙΣΜΟΣ","EVANGELISMOS","37.97633,23.74710",2],["M3-MEG","ΜΕΓΑΡΟ ΜΟΥΣΙΚΗΣ","MEGARO MOUSIKIS","37.97964,23.75282",4],["M3-AMB","ΑΜΠΕΛΟΚΗΠΟΙ","AMBELOKIPI","37.98736,23.75722",6],["M3-PAN","ΠΑΝΟΡΜΟΥ","PANORMOU","37.99312,23.76335",8],["M3-KAT","ΚΑΤΕΧΑΚΗ","KATEHAKI","37.99374,23.77619",10],["M3-ETH","ΕΘΝΙΚΗ ΑΜΥΝΑ","ETHNIKI AMYNA","37.99937,23.78576",12],["M3-HOL","ΧΟΛΑΡΓΟΣ","HOLARGOS","38.00405,23.79470",14],["M3-NOM","ΝΟΜΙΣΜΑΤΟΚΟΠΕΙΟ","NOMISMATOKOPIO","38.00975,23.80593",16],["M3-AGP","ΑΓ. ΠΑΡΑΣΚΕΥΗ","AGIA PARASKEVI","38.01720,23.81620",18],["M3-HAL","ΧΑΛΑΝΔΡΙ","HALANDRI","38.02150,23.82520",20],["M3-DPL","ΔΟΥΚ. ΠΛΑΚΕΝΤΙΑΣ","DOUKISSIS PLAKENTIAS","38.02380,23.83590",22],["M3-PAL","ΠΑΛΛΗΝΗ","PALLINI","38.00620,23.87010",28],["M3-KAN","ΠΑΙΑΝΙΑ-ΚΑΝΤΖΑ","PAIANIA-KANTZA","37.98380,23.86950",32],["M3-KOR","ΚΟΡΩΠΙ","KOROPI","37.91300,23.89480",37]],
  m3_mon:[["M3-MON","ΜΟΝΑΣΤΗΡΑΚΙ","MONASTIRAKI","37.97614,23.72567",0],["M3-SYN","ΣΥΝΤΑΓΜΑ","SYNTAGMA","37.97555,23.73525",2],["M3-EVA","ΕΥΑΓΓΕΛΙΣΜΟΣ","EVANGELISMOS","37.97633,23.74710",4],["M3-MEG","ΜΕΓΑΡΟ ΜΟΥΣΙΚΗΣ","MEGARO MOUSIKIS","37.97964,23.75282",6],["M3-AMB","ΑΜΠΕΛΟΚΗΠΟΙ","AMBELOKIPI","37.98736,23.75722",8],["M3-PAN","ΠΑΝΟΡΜΟΥ","PANORMOU","37.99312,23.76335",10],["M3-KAT","ΚΑΤΕΧΑΚΗ","KATEHAKI","37.99374,23.77619",12],["M3-ETH","ΕΘΝΙΚΗ ΑΜΥΝΑ","ETHNIKI AMYNA","37.99937,23.78576",14],["M3-HOL","ΧΟΛΑΡΓΟΣ","HOLARGOS","38.00405,23.79470",16],["M3-NOM","ΝΟΜΙΣΜΑΤΟΚΟΠΕΙΟ","NOMISMATOKOPIO","38.00975,23.80593",18],["M3-AGP","ΑΓ. ΠΑΡΑΣΚΕΥΗ","AGIA PARASKEVI","38.01720,23.81620",20],["M3-HAL","ΧΑΛΑΝΔΡΙ","HALANDRI","38.02150,23.82520",22],["M3-DPL","ΔΟΥΚ. ΠΛΑΚΕΝΤΙΑΣ","DOUKISSIS PLAKENTIAS","38.02380,23.83590",24],["M3-PAL","ΠΑΛΛΗΝΗ","PALLINI","38.00620,23.87010",30],["M3-KAN","ΠΑΙΑΝΙΑ-ΚΑΝΤΖΑ","PAIANIA-KANTZA","37.98380,23.86950",34],["M3-KOR","ΚΟΡΩΠΙ","KOROPI","37.91300,23.89480",39]],
  rail_lar:[["PR-ATH","ΣΤΑΘΜΟΣ ΛΑΡΙΣΗΣ","ATHENS (LARISSA)","37.99220,23.72110",0],["PR-NER","ΝΕΡΑΝΤΖΙΩΤΙΣΣΑ","NERANTZIOTISSA","38.04500,23.79290",12],["PR-KIF","ΚΗΦΙΣΙΑΣ","KIFISIAS","38.04070,23.80620",15],["PR-PEN","ΠΕΝΤΕΛΗΣ","PENTELIS","38.03210,23.82530",18],["PR-DPL","ΔΟΥΚ. ΠΛΑΚΕΝΤΙΑΣ","DOUKISSIS PLAKENTIAS","38.02380,23.83590",21],["PR-PAL","ΠΑΛΛΗΝΗ","PALLINI","38.00620,23.87010",27],["PR-KAN","ΚΑΝΤΖΑ","KANTZA","37.98380,23.86950",31],["PR-KOR","ΚΟΡΩΠΙ","KOROPI","37.91300,23.89480",36]]
};
/* ===== City → airport: latest departure to be at the airport by a chosen time ===== */
let RV_ORIGIN=null, RV_ARRIVE=null;
const RV_STOP={};          // route key (origin|name) → selected stop index
const LIVE_STOP={};        // stop code → {lines:{x95:[min..]}, ts}
function rvKey(o){ return RV_ORIGIN+"|"+o.name; }
function rvStopList(o){ return o.stops ? (RV_STOPS[o.stops]||[]) : []; }
function rvStop(o){ const l=rvStopList(o); if(!l.length) return null; const i=RV_STOP[rvKey(o)]||0; return {i, row:l[Math.min(i,l.length-1)]}; }
function rvOffset(o, dep){ const st=rvStop(o); if(!st||st.i===0) return 0; const v=st.row[4]; return (o.k==="bus") ? Math.round(v*rvRide(o,dep)) : Math.round(v); }
async function fetchStopLive(code){
  try{ const r=await fetch("/api/stop?s="+encodeURIComponent(code),{cache:"no-store"}); if(!r.ok) return; const j=await r.json(); LIVE_STOP[code]={lines:j.lines||{},ts:nowGR().getTime()}; }catch(e){}
}
function rvDefaultArrive(){ const d=nowGR(); d.setSeconds(0,0); d.setMinutes(Math.ceil((d.getMinutes()+120)/15)*15); return d; }
function rvRide(o,dep){ return durationMinutes(effectiveJourney(o,dep)); }
function rvPlan(o, arriveBy){
  const T=(el,en)=>JL_LANG==="el"?el:en;
  if(o.k==="taxi"){ const dep=new Date(arriveBy.getTime()-(rvRide(o,arriveBy)+o.gateWalk)*60000); const tn=taxiNow(o,dep); return {ok:true,dep,leave:dep,arrive:arriveBy,ride:rvRide(o,dep),fare:tn.fare,night:tn.night,margin:0}; }
  const win=new Date(arriveBy.getTime()-4*3600000);
  const all=scheduleDates(o,arriveBy).filter(d=>d>=win);           // departures from the ORIGIN
  const st=rvStop(o), atOrigin=!st||st.i===0;
  const stopDep=d=>new Date(d.getTime()+rvOffset(o,d)*60000);       // when it passes the chosen stop
  const arrAt=d=>new Date(d.getTime()+(rvRide(o,d)+o.gateWalk)*60000);
  const fits=all.filter(d=>arrAt(d)<=arriveBy);
  if(!fits.length){ const first=all[0]||null; if(!first) return {ok:false}; return {ok:false,firstDep:stopDep(first),firstArr:arrAt(first),lateBy:Math.round((arrAt(first)-arriveBy)/60000)}; }
  const d0=fits[fits.length-1], d1=fits.length>1?fits[fits.length-2]:null;
  const dep=stopDep(d0), arrive=arrAt(d0), walkIn=atOrigin?o.walkIn:0;
  const earlier=fits.slice(-3,-1).reverse().map(d=>({dep:stopDep(d),arr:arrAt(d)}));
  return {ok:true,dep,leave:new Date(dep.getTime()-walkIn*60000),arrive,ride:Math.round((arrive-dep)/60000)-o.gateWalk,margin:Math.round((arriveBy-arrive)/60000),earlier,atOrigin,walkIn,stop:st?st.row:null};
}
const hm=d=>fmt(d.getHours()*60+d.getMinutes());
function rvDayTag(d, ref){ const a=new Date(d); a.setHours(0,0,0,0); const b=new Date(ref); b.setHours(0,0,0,0); if(a.getTime()===b.getTime()) return ""; const T=(el,en)=>JL_LANG==="el"?el:en; return `<small class="daytag">${a<b?T("προηγ. μέρα","day before"):T("επόμ. μέρα","next day")}</small>`; }
function rvStopPicker(o){
  const l=rvStopList(o); if(l.length<2) return "";
  const T=(el,en)=>JL_LANG==="el"?el:en;
  const cur=(rvStop(o)||{i:0}).i;
  const opts=l.map((r,i)=>`<option value="${i}"${i===cur?" selected":""}>${JL_LANG==="el"?r[1]:r[2]}</option>`).join("");
  return `<div class="board"><label>${T("Επιβίβαση από","Board at")} <select class="stopsel" data-key="${rvKey(o)}">${opts}</select></label></div>`;
}
function rvLiveMeta(o){
  const st=rvStop(o); if(!o.live||!st||st.i===0) return null;
  const T=(el,en)=>JL_LANG==="el"?el:en;
  const L=LIVE_STOP[st.row[0]];
  if(!L) return `<span class="live-now dim">${T("ΖΩΝΤΑΝΑ: φόρτωση…","LIVE: loading…")}</span>`;
  const mins=(L.lines[o.live]||[]).slice(0,3);
  if(!mins.length) return `<span class="live-now dim">${T("ΖΩΝΤΑΝΑ: κανένα σε πορεία τώρα","LIVE: none on the way right now")}</span>`;
  return `<span class="live-now"><span class="pulse"></span>${T("ΖΩΝΤΑΝΑ ΤΩΡΑ: σε","LIVE NOW: in")} ${mins.map(m=>m+"′").join(" · ")}</span>`;
}
const PLANE_SVG='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg>';
function rvBody(o,p,opts={}){
  const T=(el,en)=>JL_LANG==="el"?el:en;
  const isTaxi=o.k==="taxi";
  const min=T("λεπτά","min");
  const est=(!isTaxi&&(isEstimateAt(o,p.dep)||(o.exact&&!p.atOrigin&&p.ok)))?"~":"";
  const target=hm(RV_ARRIVE);
  if(!p.ok){
    if(!p.firstDep) return "";
    return `<div class="hero"><span class="clock closed">${hm(p.firstDep)}</span><span class="hdiv"></span><span class="hfare">${o.price||""}</span></div>
      <div class="meta"><span class="in closed">${T("δεν προλαβαίνει","can't make it")}</span></div>
      <div class="arrive">${T("Το πρώτο","The first one")} ${T("φεύγει","leaves")} <b>${hm(p.firstDep)}</b> ${T("και είναι στις Αναχωρήσεις","and is at Departures at")} <b>${hm(p.firstArr)}</b> — <b>${p.lateBy} ${min}</b> ${T("μετά τις","after")} ${target}.</div>${sourceLine(o)}`;
  }
  const stopName=p.stop?(JL_LANG==="el"?p.stop[1]:p.stop[2]):"";
  const fare=isTaxi?p.fare:o.price;
  const spareCls=p.margin<15?"spare tight":"spare";
  const spare=isTaxi?"":` · <span class="${spareCls}">${p.margin<=0?T("χωρίς περιθώριο","no slack"):`${est}${p.margin} ${T("λεπτά περιθώριο","min to spare")}`}</span> ${T("για τις","for")} ${target}`;
  const cmp=(opts.laterThan>0)?` · <span class="vs">${T(`φεύγεις ${opts.laterThan} λεπτά νωρίτερα από ό,τι με ${opts.laterName}`,`you leave ${opts.laterThan} min earlier than by ${opts.laterName}`)}</span>`:"";
  let meta;
  if(isTaxi) meta=`<span class="in">${T("κατόπιν ζήτησης","on demand")} · ${p.night?T("νυχτερινή χρέωση","night fare"):T("ημερήσια χρέωση","day fare")}${o.est?T(" · με μετρητή"," · metered"):""}</span>`;
  else meta=rvLiveMeta(o)||(p.atOrigin?`<span class="in wait">${T("από","from")} ${tr(o.stop).split(" (")[0]}</span>`:`<span class="in wait">${T("από","from")} <span class="from">${stopName}</span></span>`);
  const hero=`<div class="hero"><span class="clock">${est}${hm(p.dep)}</span><span class="hdiv"></span><span class="hfare">${fare}</span></div><div class="meta">${meta}</div>`;
  const arrive=`<div class="arrive">${T("Στις Αναχωρήσεις","At Departures")} <b>${est}${hm(p.arrive)}</b>${spare}${cmp}</div>`;
  let steps;
  if(isTaxi){
    steps=`<div class="step"><span class="sic">${modeIcon("taxi")}</span><div class="stx"><b>~${p.ride} ${min} ${T("διαδρομή","ride")}</b> · ${T("πιάτσα ή εφαρμογή","rank or app")}${o.apps?` · ${o.apps.map(k=>k==="bolt"?"Bolt":APP[k].label).join(", ")}`:""}</div></div>
      <div class="step"><span class="sic">${PLANE_SVG}</span><div class="stx"><b>${hm(p.arrive)} ${T("στις Αναχωρήσεις","at Departures")}</b></div></div>`;
  } else {
    const walkStart=p.atOrigin?`<div class="step"><span class="sic">${STEP_SVG.walk}</span><div class="stx"><b>${o.walkIn} ${min} ${T("με τα πόδια ως","walk to")} ${o.k==="bus"?T("την αφετηρία","the stop"):T("την αποβάθρα","the platform")}</b> · ${tr(o.stop)}</div>${stopLink(o)}</div>`:"";
    const rideFrom=p.atOrigin?"":`${stopName} → ${T("Αεροδρόμιο","Airport")} · `;
    const ride=`<div class="step"><span class="sic">${modeIcon(o.k)}</span><div class="stx"><b>${est}${p.ride} ${min} ${T("διαδρομή","ride")}</b> · ${rideFrom}${tr(o.payment||"")}</div>${p.atOrigin?"":stopLink({startPin:true,ll:p.stop[3]},T("Χάρτης","Map"))}</div>`;
    const walkEnd=`<div class="step"><span class="sic">${STEP_SVG.walk}</span><div class="stx"><b>${o.gateWalk} ${min} ${T("με τα πόδια ως τις Αναχωρήσεις","walk to Departures")}</b> · ${tr(o.gate)}</div></div>`;
    const at=`<div class="step"><span class="sic">${PLANE_SVG}</span><div class="stx"><b>${est}${hm(p.arrive)} ${T("στις Αναχωρήσεις","at Departures")}</b></div></div>`;
    steps=walkStart+ride+walkEnd+at;
  }
  const earlier=(!isTaxi&&p.earlier&&p.earlier.length)?`<div class="next-line"><span class="lbl">${T("ΝΩΡΙΤΕΡΑ","EARLIER")}</span>${p.earlier.map(e=>`<b>${est}${hm(e.dep)}</b><span class="to">→ ${est}${hm(e.arr)}</span>`).join(`<span class="to">·</span>`)}</div>`:"";
  const note=o.note?`<div class="note-plain">${tr(o.note)}</div>`:"";
  return `${rvStopPicker(o)}${hero}${arrive}<div class="steps">${steps}</div>${earlier}${note}${sourceLine(o)}`;
}
function rvCard(o,p,opts={}){
  const T=(el,en)=>JL_LANG==="el"?el:en;
  const tags=[];
  if(opts.fastest) tags.push(`<span class="rtag rtag-fast">${T("Γρηγορότερο ΜΜΜ","Fastest transit")}</span>`);
  if(opts.cheapest){ tags.push(`<span class="rtag rtag-cheap">${T("Φθηνότερο","Cheapest")}</span>`); if(opts.saves) tags.push(`<span class="rtag-meta">${T(`€${opts.saves} λιγότερα`,`€${opts.saves} less`)}</span>`); }
  const tagcol=tags.length?`<div class="tagcol">${tags.join("")}</div>`:"";
  const isTaxi=o.k==="taxi";
  const nameHtml=isTaxi?tr(o.name):`${tr(o.name)} <span class="dir"><span class="arw">→</span> ${T("Αεροδρόμιο","Airport")}</span>`;
  const op=o.op?`<div class="op">${tr(o.op)}</div>`:"";
  return `<div class="card b-card${opts.fastest?' fast':''}${(opts.cheapest&&!opts.fastest)?' cheap':''}${isTaxi?' taxi':''}"><div class="headline"><div class="mi">${modeIcon(o.k)}</div><div class="hmain"><h2>${nameHtml}</h2>${op}</div>${tagcol}</div>${rvBody(o,p,opts)}</div>`;
}
function rvAltRow(o,p){
  const T=(el,en)=>JL_LANG==="el"?el:en;
  const isTaxi=o.k==="taxi";
  const nameHtml=isTaxi?tr(o.name):`${tr(o.name)} <span class="dir"><span class="arw">→</span> ${T("Αεροδρόμιο","Airport")}</span>`;
  let summary;
  if(!p.ok) summary=p.firstDep?`${T("δεν προλαβαίνει","can't make it")} · ${T("πρώτο","first")} ${hm(p.firstDep)} → ${hm(p.firstArr)}`:T("δεν λειτουργεί","not running");
  else if(isTaxi) summary=`<b class="tm">${hm(p.dep)}</b> ${T("κατόπιν ζήτησης","on demand")} · ${T("Αναχωρήσεις","Departures")} ${hm(p.arrive)}`;
  else { const est=(isEstimateAt(o,p.dep)||(o.exact&&!p.atOrigin))?"~":""; summary=`<b class="tm">${est}${hm(p.dep)}</b> ${T("φεύγει","leaves")} · ${T("Αναχωρήσεις","Departures")} ${est}${hm(p.arrive)} · ${p.margin} ${T("λεπτά περιθώριο","min to spare")}`; }
  const open=ALT_ROWS_OPEN.has(o.name);
  const more=`<span class="alt-more">${open?T("Λιγότερα","Less"):T("Λεπτομέρειες","Details")} <span class="alt-chev">▾</span></span>`;
  return `<div class="alt-item${open?' open':''}"><button class="alt-row" type="button" data-alt="${encodeURIComponent(o.name||"")}" aria-expanded="${open}"><div class="mi">${modeIcon(o.k)}</div><div class="an"><b>${nameHtml}</b><span>${summary}</span></div><div class="ap">${isTaxi?p.fare:(o.price||"")}${more}</div></button><div class="alt-detail"${open?"":" hidden"}>${rvBody(o,p)}</div></div>`;
}
function renderReverse(code){
  const ap=AIRPORTS[code]; const rv=ap&&ap.reverse; if(!rv) return;
  const box=document.getElementById("rvcards"); if(!box) return;
  if(!RV_ORIGIN) RV_ORIGIN=rv.origins[0].id;
  if(!RV_ARRIVE) RV_ARRIVE=rvDefaultArrive();
  const cur=rv.origins.find(x=>x.id===RV_ORIGIN)||rv.origins[0];
  const T=(el,en)=>JL_LANG==="el"?el:en;
  const chips=document.getElementById("chips");
  if(chips){ chips.innerHTML=rv.origins.map(x=>`<button class="chip ${x.id===cur.id?'on':''}" data-id="${x.id}">${tr(x.label)}</button>`).join("");
    chips.querySelectorAll(".chip").forEach(b=>b.onclick=()=>{RV_ORIGIN=b.dataset.id;renderReverse(code);rvRefreshLive(code);}); }
  const rows=cur.routes.map(o=>({o,p:rvPlan(o,RV_ARRIVE)}));
  const pub=rows.filter(x=>x.o.k!=="taxi"&&x.p.ok).sort((a,b)=>b.p.dep-a.p.dep);   // latest departure first
  const fastest=pub[0]||null;
  let cheapest=null; pub.forEach(x=>{ const v=priceNum(x.o.price); if(v!=null&&(!cheapest||v<priceNum(cheapest.o.price))) cheapest=x; });
  if(cheapest===fastest) cheapest=null;
  const leads=[fastest,cheapest].filter(Boolean);
  const rest=rows.filter(x=>!leads.includes(x)).sort((a,b)=>{ const ta=a.o.k==="taxi",tb=b.o.k==="taxi"; if(ta!==tb) return ta?1:-1; if(a.p.ok!==b.p.ok) return a.p.ok?-1:1; return (b.p.dep||0)-(a.p.dep||0); });
  box.innerHTML=leads.map(x=>{
    const opts={fastest:x===fastest,cheapest:x===cheapest};
    if(x===cheapest&&fastest){ const pf=priceNum(fastest.o.price),pc=priceNum(x.o.price); if(pf!=null&&pc!=null){ opts.saves=(pf-pc).toFixed(2).replace(/\.00$/,""); if(JL_LANG==="el") opts.saves=opts.saves.replace(".",","); }
      opts.laterThan=Math.max(0,Math.round((fastest.p.arrive-x.p.arrive)/60000))>0?0:0; // both arrive before target; compare departures instead
      const earlierBy=Math.round((fastest.p.dep-x.p.dep)/60000); if(earlierBy>0){ opts.laterThan=earlierBy; opts.laterName=tr(fastest.o.short||fastest.o.name); }
    }
    return rvCard(x.o,x.p,opts);
  }).join("")+(rest.length?`<button class="alt-toggle${ALT_OPEN?' open':''}" id="alt-toggle" type="button" aria-expanded="${ALT_OPEN}"><span>${T("Άλλοι τρόποι","Other ways")} · ${rest.length}</span><span class="chev">▾</span></button><div class="alt-list" id="alt-list"${ALT_OPEN?"":" hidden"}>${rest.map(x=>rvAltRow(x.o,x.p)).join("")}</div>`:"");
  wireAltToggle();
  box.querySelectorAll(".stopsel").forEach(sel=>sel.onchange=()=>{ RV_STOP[sel.dataset.key]=Number(sel.value); renderReverse(code); rvRefreshLive(code); });
  updateArrivePicker();
}
function ensureArrivePicker(){
  if(document.getElementById("arr-slider")) return;
  const anchor=document.getElementById("chips"); if(!anchor) return;
  const T=(el,en)=>JL_LANG==="el"?el:en;
  anchor.previousElementSibling && anchor.previousElementSibling.classList.contains("qh") && (anchor.previousElementSibling.textContent=T("Από","From"));
  const qh=anchor.previousElementSibling && anchor.previousElementSibling.classList.contains("qh") ? anchor.previousElementSibling : anchor;
  qh.insertAdjacentHTML("beforebegin",`
    <section class="ask" aria-label="${T("Ώρα άφιξης στο αεροδρόμιο","Time to be at the airport")}">
      <div class="q">${T("Στο αεροδρόμιο στις","At the airport by")}</div>
      <div class="big"><b id="arr-label">--:--</b><button type="button" class="day-btn" id="arr-d0">${T("ΣΗΜΕΡΑ","TODAY")}</button><button type="button" class="day-btn" id="arr-d1">${T("ΑΥΡΙΟ","TOMORROW")}</button></div>
      <input id="arr-slider" class="time-slider" type="range" min="0" max="95" step="1" value="24" aria-label="${T("Ώρα άφιξης στο αεροδρόμιο","Time to be at the airport")}">
      <div class="time-slider-labels"><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:45</span></div>
    </section>`);
  const setDay=off=>{ const d=nowGR(); d.setHours(0,0,0,0); d.setDate(d.getDate()+off); d.setMinutes(RV_ARRIVE.getHours()*60+RV_ARRIVE.getMinutes()); RV_ARRIVE=d; renderReverse(CODE); };
  document.getElementById("arr-d0").onclick=()=>setDay(0);
  document.getElementById("arr-d1").onclick=()=>setDay(1);
  document.getElementById("arr-slider").addEventListener("input",e=>{ const d=new Date(RV_ARRIVE); d.setHours(0,0,0,0); d.setMinutes(Number(e.target.value)*15); RV_ARRIVE=d; renderReverse(CODE); });
}
function updateArrivePicker(){
  const sl=document.getElementById("arr-slider"); if(!sl||!RV_ARRIVE) return;
  const mins=RV_ARRIVE.getHours()*60+RV_ARRIVE.getMinutes();
  sl.value=String(Math.round(mins/15));
  document.getElementById("arr-label").textContent=fmt(mins);
  const today=nowGR(); today.setHours(0,0,0,0); const d=new Date(RV_ARRIVE); d.setHours(0,0,0,0); const off=Math.round((d-today)/86400000);
  document.getElementById("arr-d0").classList.toggle("on",off===0); document.getElementById("arr-d1").classList.toggle("on",off===1);
}
function rvRefreshLive(code){
  const ap=AIRPORTS[code]; const rv=ap&&ap.reverse; if(!rv) return;
  const cur=rv.origins.find(x=>x.id===RV_ORIGIN); if(!cur) return;
  const codes=new Set();
  cur.routes.forEach(o=>{ const st=rvStop(o); if(o.live&&st&&st.i>0) codes.add(st.row[0]); });
  if(!codes.size) return;
  Promise.all([...codes].map(fetchStopLive)).then(()=>renderReverse(code));
}
function initReverse(code){ if(!RV_ARRIVE) RV_ARRIVE=rvDefaultArrive(); ensureArrivePicker(); renderReverse(code); setInterval(()=>renderReverse(code),60000); setInterval(()=>rvRefreshLive(code),30000); }
/* ===== Route map (Athens destinations): one collapsible map of every option to the chosen destination =====
   Geometry comes from real stop coordinates (RV_STOPS: OASA telematics / STASY, city → airport order).
   M1/M2 short legs: station coordinates (approx). Rows here: [EL, EN, lat, lng, minutes-from-airport]. */
const GEO_AIRPORT=["ΑΕΡΟΔΡΟΜΙΟ","AIRPORT",37.9369,23.9447];
/* Real route geometry, airport → city (built Dec 2026 by a one-off script, not at runtime):
   buses X95/X96/X93 = official OASA static GTFS shapes + stop patterns (data.gov.gr, feed of 18 Nov 2026; X93 = temporary works routing);
   map draws lines side by side with leaflet.polylineoffset (MIT, vendor/leaflet/).
   metro M1/M2/M3 + suburban rail = track geometry © OpenStreetMap contributors (ODbL), via github.com/angelospk/staseis-rt (MIT);
   rail: the OSM corridor's SKA spur + Ano Liosia loop removed (airport trains run straight through). Stop markers are snapped onto the line.
   Each key: {line, pts:[[lat,lng]…] simplified to ~6 m, stops:[[EL,EN,lat,lng,fraction-of-distance]], km}. */
const ROUTE_GEO={"x95":{"line":"bus","pts":[[37.9362,23.94646],[37.93904,23.94875],[37.94025,23.94839],[37.94056,23.94781],[37.92819,23.93587],[37.92341,23.93104],[37.9221,23.92991],[37.92167,23.93007],[37.92153,23.93031],[37.92146,23.93063],[37.92159,23.93094],[37.92117,23.9317],[37.92138,23.9319],[37.92177,23.93113],[37.92222,23.93113],[37.92256,23.93024],[37.91832,23.92667],[37.9171,23.92541],[37.91595,23.92369],[37.91481,23.92078],[37.91291,23.9121],[37.90914,23.90335],[37.90877,23.90193],[37.90915,23.89978],[37.91016,23.89858],[37.91243,23.89656],[37.92401,23.88942],[37.92795,23.88778],[37.93244,23.88673],[37.93382,23.88659],[37.9352,23.88664],[37.93838,23.88718],[37.94264,23.88652],[37.95669,23.88677],[37.95729,23.88685],[37.96209,23.886],[37.96414,23.88521],[37.96595,23.8842],[37.96814,23.88249],[37.97138,23.8795],[37.97832,23.87196],[37.97983,23.87089],[37.98148,23.87026],[37.98371,23.87011],[37.98457,23.87026],[37.99237,23.87277],[37.99363,23.87297],[37.99452,23.87296],[38.00281,23.87075],[38.00371,23.87084],[38.00508,23.87171],[38.00527,23.87135],[38.00775,23.85775],[38.00923,23.85244],[38.01111,23.83985],[38.01279,23.83586],[38.01391,23.83027],[38.01364,23.82059],[38.01077,23.80923],[38.00828,23.80374],[38.00732,23.801],[38.00695,23.79914],[38.00602,23.79645],[38.00547,23.79528],[38.00274,23.79161],[38.00214,23.79032],[38.00097,23.78706],[37.99976,23.78505],[37.99679,23.78124],[37.99372,23.77664],[37.99317,23.77597],[37.9928,23.77534],[37.9911,23.77153],[37.98927,23.76899],[37.98794,23.76655],[37.98693,23.76534],[37.98613,23.76345],[37.98649,23.76118],[37.98548,23.76047],[37.98425,23.75923],[37.98347,23.75822],[37.98265,23.7567],[37.9821,23.75599],[37.97961,23.75358],[37.97752,23.75108],[37.9771,23.75043],[37.97535,23.74301],[37.97617,23.73633],[37.97601,23.73548],[37.9761,23.73433],[37.97562,23.7341],[37.97519,23.7341],[37.97499,23.73423],[37.97493,23.73461]],"stops":[["ΑΕΡΟΔΡΟΜΙΟ","AIRPORT",37.93668,23.94684,0.002],["ΕΜΠ/ΚΟ ΠΑΡΚΟ ΑΕΡΟΔΡΟΜΙΟΥ","AIRPORT RETAIL PARK",37.92399,23.93163,0.09],["ΚΤΙΡΙΟ ΔΙΟΙΚΗΣΗΣ","ADMINISTRATION BUILDING",37.92161,23.93145,0.107],["ΑΤΤΙΚΕΣ ΔΙΑΔΡΟΜΕΣ","ATTIKES DIADROMES",37.95789,23.88675,0.39],["ΣΕΑ","SEA SERVICE AREA",37.97125,23.87962,0.441],["ΓΕΦΥΡΑ","GEFYRA",38.00555,23.86982,0.574],["ΠΥΡΓΟΣ","PYRGOS",38.00657,23.86423,0.59],["ΠΑΝΑΓΙΤΣΑ","PANAGITSA",38.00907,23.85301,0.622],["ΠΛ. ΑΓ. ΠΑΡΑΣΚΕΥΗΣ","PL. AG. PARASKEVIS",38.01331,23.81931,0.717],["ΝΟΜΙΣΜΑΤΟΚΟΠΕΙΟ","NOMISMATOKOPIO METRO",38.00923,23.80584,0.757],["7η ΧΟΛΑΡΓΟΥ","7TH CHOLARGOU",38.00739,23.80121,0.771],["ΣΤ. ΕΘΝ. ΑΜΥΝΑ","ETHNIKI AMYNA METRO",37.99953,23.78475,0.824],["ΕΡΡΙΚΟΣ ΝΤΥΝΑΝ","HENRY DUNANT HOSPITAL",37.99026,23.77037,0.875],["ΚΑΡΑΝΙΚΑ","KARANIKA",37.98716,23.76561,0.892],["ΠΛ. ΑΜΠΕΛΟΚΗΠΩΝ","PL. ABELOKIPON",37.98536,23.76035,0.91],["ΠΛ. ΜΑΒΙΛΗ","PL. MAVILI",37.98251,23.75651,0.925],["ΙΛΙΣΙΑ","ILISIA",37.97846,23.7522,0.943],["ΝΟΣΟΚ. ΕΥΑΓΓΕΛΙΣΜΟΣ","EVANGELISMOS HOSPITAL",37.97648,23.74778,0.957],["ΡΗΓΙΛΛΗΣ","RIGILLIS",37.97543,23.74243,0.972],["ΣΥΝΤΑΓΜΑ","SYNTAGMA",37.97493,23.73461,1.0]],"km":32.0},"x96":{"line":"bus","pts":[[37.93774,23.94755],[37.93952,23.94858],[37.9406,23.94794],[37.94062,23.94734],[37.93983,23.94651],[37.93875,23.94603],[37.92905,23.93682],[37.92261,23.93021],[37.92167,23.93002],[37.92145,23.93068],[37.92157,23.93097],[37.92116,23.93169],[37.92139,23.93188],[37.92175,23.93119],[37.92238,23.93097],[37.92246,23.93043],[37.92223,23.92987],[37.91745,23.92578],[37.91635,23.92437],[37.91546,23.92273],[37.91482,23.92092],[37.91321,23.91324],[37.91211,23.91006],[37.9065,23.89863],[37.90568,23.89742],[37.90172,23.89301],[37.9009,23.89189],[37.89915,23.88776],[37.8989,23.88686],[37.89864,23.88494],[37.89629,23.88396],[37.89235,23.883],[37.89163,23.88271],[37.89133,23.88217],[37.8912,23.88164],[37.88985,23.88154],[37.88911,23.88137],[37.88818,23.88097],[37.8821,23.87418],[37.88029,23.87141],[37.87737,23.86797],[37.87225,23.85925],[37.86841,23.85393],[37.86277,23.8477],[37.86226,23.847],[37.86136,23.84449],[37.86064,23.8431],[37.85968,23.84254],[37.85904,23.84191],[37.8583,23.84056],[37.8569,23.83419],[37.85656,23.83329],[37.85548,23.83179],[37.85487,23.83131],[37.84965,23.8289],[37.84896,23.82844],[37.8484,23.82784],[37.84487,23.8212],[37.83451,23.80488],[37.83431,23.8043],[37.83376,23.80363],[37.83338,23.80272],[37.8343,23.79718],[37.83464,23.79678],[37.83511,23.79064],[37.83483,23.78927],[37.83369,23.78624],[37.83301,23.78144],[37.83298,23.78048],[37.8337,23.77417],[37.83353,23.77262],[37.83461,23.7724],[37.83503,23.77221],[37.83561,23.77091],[37.83744,23.76484],[37.83805,23.76374],[37.84557,23.75487],[37.84622,23.75433],[37.84692,23.7539],[37.84844,23.7533],[37.84919,23.75312],[37.85138,23.75292],[37.85364,23.75195],[37.85809,23.75204],[37.85883,23.75195],[37.8596,23.75159],[37.86048,23.75069],[37.86255,23.7477],[37.86369,23.74653],[37.87592,23.73249],[37.87653,23.7319],[37.87696,23.73163],[37.88,23.73048],[37.88563,23.727],[37.893,23.72213],[37.89424,23.72161],[37.89986,23.71995],[37.90251,23.71991],[37.90403,23.7194],[37.9067,23.71725],[37.90881,23.71511],[37.9093,23.71445],[37.91062,23.71173],[37.91245,23.70954],[37.9134,23.70895],[37.91422,23.70817],[37.91652,23.70519],[37.91695,23.70443],[37.91725,23.70346],[37.91743,23.70245],[37.91781,23.70167],[37.91809,23.70132],[37.91902,23.70086],[37.91972,23.70032],[37.92037,23.69943],[37.92083,23.69864],[37.92297,23.69367],[37.92464,23.69202],[37.92753,23.68983],[37.92796,23.6892],[37.92879,23.68759],[37.92907,23.68729],[37.9297,23.68707],[37.93044,23.68709],[37.93129,23.68763],[37.93186,23.68823],[37.93214,23.68877],[37.9327,23.69293],[37.93302,23.69393],[37.93354,23.69468],[37.93384,23.69417],[37.93455,23.69474],[37.9351,23.69482],[37.9359,23.69473],[37.93648,23.6946],[37.93705,23.69402],[37.93791,23.69132],[37.93837,23.69058],[37.93983,23.68982],[37.94036,23.68912],[37.94239,23.68548],[37.94297,23.68403],[37.94431,23.67937],[37.94461,23.67674],[37.94484,23.67137],[37.94475,23.66681],[37.9443,23.66388],[37.94425,23.66292],[37.94453,23.66207],[37.94774,23.65704],[37.94835,23.65506],[37.94874,23.65231],[37.94863,23.65121],[37.9483,23.65082],[37.94506,23.64886],[37.94326,23.64729],[37.94305,23.64687],[37.94534,23.64266],[37.9456,23.64239],[37.94889,23.64236],[37.94936,23.64195],[37.94939,23.64109],[37.94938,23.6373],[37.94922,23.63615],[37.94856,23.63582],[37.94666,23.63599],[37.94598,23.63566],[37.94543,23.63498],[37.94474,23.63292],[37.94457,23.63007],[37.94441,23.62915],[37.94302,23.62586],[37.94298,23.62564],[37.94337,23.62511],[37.94321,23.62449]],"stops":[["ΑΕΡΟΔΡΟΜΙΟ","AIRPORT",37.93774,23.94755,0.0],["ΕΜΠ/ΚΟ ΠΑΡΚΟ ΑΕΡΟΔΡΟΜΙΟΥ","AIRPORT RETAIL PARK",37.92399,23.93163,0.061],["ΚΤΙΡΙΟ ΔΙΟΙΚΗΣΗΣ","ADMINISTRATION BUILDING",37.92161,23.93145,0.073],["ΔΙΑΣΤΑΥΡΩΣΗ ΚΟΡΩΠΙΟΥ","KOROPI JUNCTION",37.89059,23.8816,0.209],["ΖΗΝΩΝΟΣ","ZINONOS",37.88292,23.8751,0.233],["ΨΗΛΟΚΟΡΥΦΗ","PSILOKORYFI",37.85789,23.83871,0.329],["ΣΧ. ΕΥΕΛΠΙΔΩΝ","EVELPIDON SCHOOL",37.84082,23.81482,0.396],["ΕΚΚΛΗΣΙΑ","EKKLISIA",37.83349,23.80203,0.427],["ΔΙΛΟΦΟ","DILOFO",37.83486,23.7894,0.453],["ΠΗΓΑΔΑΚΙΑ","PIGADAKIA",37.83361,23.77333,0.486],["ΓΑΛΗΝΗ","GALINI",37.8376,23.76454,0.507],["ΝΟΣΟΚΟΜΕΙΟ","HOSPITAL",37.84827,23.75336,0.542],["Α' ΠΛΑΖ ΒΟΥΛΑΣ","A' PLAZ VOULAS",37.8508,23.75298,0.549],["ΠΙΚΠΑ","PIKPA",37.85376,23.75195,0.556],["ΑΣΤΕΡΙΑ","ASTERIA",37.85644,23.752,0.563],["ΑΝΤΩΝΟΠΟΥΛΟΥ","ANTONOPOULOU",37.86097,23.74999,0.576],["ΠΛ. ΓΛΥΦΑΔΑΣ","PL. GLYFADAS",37.86362,23.7466,0.585],["5η ΓΛΥΦΑΔΑΣ","5TH GLYFADAS",37.8663,23.74353,0.594],["4η ΓΛΥΦΑΔΑΣ","4TH GLYFADAS",37.86908,23.74034,0.604],["3η ΓΛΥΦΑΔΑΣ","3RD GLYFADAS",37.87159,23.73746,0.612],["2η ΓΛΥΦΑΔΑΣ","2ND GLYFADAS",37.87345,23.73532,0.618],["ΔΙΚΗΓΟΡΙΚΑ","DIKIGORIKA",37.87477,23.7338,0.623],["ΚΟΛΛΕΓΙΟ","KOLLEGIO",37.87764,23.73137,0.631],["4η ΕΛΛΗΝΙΚΟΥ","4TH ELLINIKOU",37.88101,23.72986,0.64],["2η ΕΛΛΗΝΙΚΟΥ","2ND ELLINIKOU",37.88552,23.72707,0.653],["1η ΑΓ. ΚΟΣΜΑ","1ST AG. KOSMA",37.89825,23.72042,0.687],["5η ΚΑΛΑΜΑΚΙΟΥ","5TH KALAMAKIOU",37.90499,23.71863,0.705],["3η ΚΑΛΑΜΑΚΙΟΥ","3RD KALAMAKIOU",37.91041,23.71216,0.724],["1η ΚΑΛΑΜΑΚΙΟΥ","1ST KALAMAKIOU",37.91491,23.70727,0.739],["ΕΔΕΜ","EDEM",37.91858,23.70108,0.754],["ΦΛΟΙΣΒΟΣ","FLOISVOS",37.92577,23.69116,0.782],["ΓΕΦΥΡΑ","GEFYRA",37.93298,23.69381,0.812],["ΤΖΙΤΖΙΦΙΕΣ","TZITZIFIES",37.94163,23.68684,0.843],["ΓΥΜΝΑΣΙΟ","GYMNASIO",37.94463,23.67635,0.866],["ΗΣΑΠ Ν.ΦΑΛΗΡΟΥ","ISAP N.FALIROU",37.94466,23.66619,0.886],["ΔΗΜΟΤΙΚΟ","DIMOTIKO",37.94518,23.64893,0.929],["ΝΑΤ","NAT",37.94458,23.64406,0.942],["ΠΛ. ΚΑΡΑΙΣΚΑΚΗ","PL. KARAISKAKI",37.94573,23.64239,0.947],["ΣΤ.ΜΕΤΡΟ ΠΕΙΡΑΙΑΣ","PIRAEUS METRO",37.94798,23.64237,0.952],["ΟΣΕ","OSE",37.94823,23.63585,0.97],["ΥΕΝ","YEN",37.94306,23.62595,0.997],["ΠΕΙΡΑΙΑΣ ΔΡΑΠΕΤΣΩΝΑ","PIRAEUS PORT, GATE E1",37.94321,23.62449,1.0]],"km":44.4},"x93":{"line":"bus","pts":[[37.93633,23.94638],[37.93919,23.94869],[37.94059,23.94792],[37.94023,23.94664],[37.93888,23.94615],[37.9287,23.93642],[37.92725,23.93478],[37.92249,23.9302],[37.92178,23.93001],[37.9215,23.93033],[37.92155,23.93099],[37.92115,23.93167],[37.92138,23.93192],[37.92178,23.93119],[37.92235,23.93102],[37.92249,23.93032],[37.92191,23.92966],[37.91765,23.92601],[37.9161,23.92394],[37.91564,23.92307],[37.91487,23.92095],[37.91289,23.91195],[37.9091,23.9032],[37.90879,23.90217],[37.90873,23.90112],[37.90897,23.9001],[37.90946,23.89923],[37.91313,23.896],[37.92467,23.88908],[37.92895,23.88746],[37.93145,23.88688],[37.9352,23.88661],[37.93835,23.88711],[37.94238,23.88651],[37.95663,23.88676],[37.96106,23.88627],[37.96259,23.88583],[37.96546,23.88446],[37.96709,23.8834],[37.97143,23.87947],[37.97905,23.87136],[37.98076,23.87045],[37.98257,23.87005],[37.98439,23.87021],[37.99275,23.87285],[37.9946,23.87298],[38.00483,23.87011],[38.00837,23.86884],[38.01343,23.86785],[38.01498,23.86718],[38.01658,23.86604],[38.01801,23.86453],[38.01871,23.86358],[38.01976,23.86165],[38.02079,23.85854],[38.02396,23.83696],[38.02461,23.83476],[38.02708,23.82972],[38.02809,23.82816],[38.03361,23.82224],[38.03659,23.81864],[38.03801,23.81641],[38.03882,23.81458],[38.04213,23.80462],[38.04275,23.80383],[38.04299,23.8015],[38.0463,23.79009],[38.05644,23.77345],[38.05959,23.76553],[38.06,23.76353],[38.0606,23.75508],[38.06202,23.75044],[38.06193,23.74951],[38.06153,23.74871],[38.06088,23.74819],[38.0592,23.74741],[38.05774,23.74653],[38.05262,23.74471],[38.05184,23.74432],[38.05114,23.74381],[38.04498,23.73711],[38.04386,23.73566],[38.04207,23.73442],[38.03861,23.73382],[38.03777,23.7335],[38.03698,23.73302],[38.03241,23.72967],[38.03163,23.72948],[38.02587,23.73134],[38.02475,23.73102],[38.01742,23.72821],[38.01229,23.72864],[38.01274,23.72459],[38.01324,23.72229],[38.01179,23.72172],[38.01043,23.7219],[38.00923,23.7217],[38.00922,23.72156],[38.01299,23.71971],[38.01369,23.71985],[38.01404,23.71969],[38.01474,23.71914],[38.01546,23.71893],[38.01624,23.71884],[38.01703,23.71943],[38.01696,23.71985],[38.01681,23.71988],[38.01425,23.71845],[38.01208,23.71788],[38.01136,23.71781],[38.01016,23.7173],[38.00874,23.71494],[38.00794,23.71397],[38.00605,23.71203],[38.00551,23.71118],[38.00456,23.70888],[38.00212,23.70587],[38.00165,23.70514],[38.00114,23.70408],[37.99998,23.70103],[37.99802,23.69673],[37.99659,23.69482],[37.99627,23.69467],[37.99753,23.69634],[37.99847,23.69826],[37.9979,23.69936]],"stops":[["ΑΕΡΟΔΡΟΜΙΟ","AIRPORT",37.93674,23.94671,0.001],["ΕΜΠ/ΚΟ ΠΑΡΚΟ ΑΕΡΟΔΡΟΜΙΟΥ","AIRPORT RETAIL PARK",37.92398,23.93164,0.067],["ΚΤΙΡΙΟ ΔΙΟΙΚΗΣΗΣ","ADMINISTRATION BUILDING",37.92163,23.93146,0.08],["ΑΤΤΙΚΕΣ ΔΙΑΔΡΟΜΕΣ","ATTIKES DIADROMES",37.95788,23.88662,0.289],["ΣΕΑ","SEA SERVICE AREA",37.97126,23.87963,0.327],["ΚΗΦΙΣΙΑΣ","KIFISIAS",38.04277,23.80367,0.601],["ΚΟΜΒΟΣ ΝΕΑΣ ΦΙΛΑΔΕΛΦΕΙΑΣ","NEA FILADELFIA JUNCTION",38.04872,23.74118,0.763],["ΓΕΦΥΡΑ","GEFYRA",38.0127,23.7286,0.863],["ΚΤΕΛ ΛΙΟΣΙΩΝ","KTEL LIOSION",38.01009,23.72184,0.886],["ΣΤ. ΥΠΕΡ/ΚΩΝ ΛΙΟΣΙΩΝ","LIOSION COACH STATION",38.01035,23.72101,0.892],["ΡΟΣΙΝΙΟΛ","ROSINIOL",38.00822,23.71431,0.937],["ΚΟΛΟΚΥΝΘΟΥΣ","KOLOKYNTHOUS",38.00243,23.70626,0.959],["ΣΤ. ΥΠΕΡΑΣΤΙΚΩΝ ΛΕΩΦΟΡΕΙΩΝ ΚΗΦΙΣΟΥ","KIFISOS COACH STATION",37.9979,23.69936,1.0]],"km":43.2},"m3_syn":{"line":"m3","pts":[[37.93688,23.94473],[37.91779,23.92656],[37.9168,23.92545],[37.916,23.92429],[37.91524,23.92277],[37.91472,23.92129],[37.9132,23.91393],[37.91255,23.91162],[37.91185,23.90986],[37.90949,23.90493],[37.90857,23.90252],[37.90845,23.90151],[37.90855,23.90044],[37.90888,23.8995],[37.90934,23.89878],[37.91006,23.89808],[37.91341,23.89543],[37.92292,23.88977],[37.926,23.8883],[37.92957,23.88712],[37.93237,23.88656],[37.93565,23.88625],[37.95905,23.88626],[37.96095,23.88603],[37.96322,23.88538],[37.96541,23.8843],[37.96748,23.88281],[37.96874,23.88163],[37.97838,23.87161],[37.9796,23.87069],[37.98122,23.86998],[37.98259,23.86975],[37.98417,23.86986],[37.99188,23.87237],[37.99347,23.87265],[37.99476,23.87266],[37.99596,23.87244],[38.0044,23.87001],[38.00804,23.86872],[38.01273,23.86783],[38.01467,23.8671],[38.01652,23.86584],[38.01796,23.86433],[38.01864,23.86337],[38.01928,23.86227],[38.02014,23.86015],[38.02052,23.85875],[38.02081,23.85713],[38.02173,23.85056],[38.022,23.84729],[38.02294,23.84125],[38.02336,23.83943],[38.02456,23.83691],[38.02469,23.83646],[38.02475,23.83592],[38.02465,23.83486],[38.02346,23.83079],[38.02309,23.82818],[38.02118,23.81798],[38.02063,23.81645],[38.01999,23.81548],[38.01712,23.8125],[38.01475,23.81085],[38.01122,23.80819],[38.01001,23.80715],[38.00934,23.80631],[38.00846,23.80438],[38.00724,23.80115],[38.00686,23.7992],[38.00561,23.79575],[38.00249,23.7914],[38.00215,23.79066],[38.00108,23.78751],[38.0002,23.78598],[37.99917,23.78449],[37.99724,23.78207],[37.99649,23.781],[37.99493,23.77838],[37.99341,23.77631],[37.99246,23.77478],[37.99151,23.77241],[37.99146,23.77167],[37.99153,23.77086],[37.99179,23.77004],[37.99304,23.76708],[37.99322,23.76595],[37.99328,23.76487],[37.99323,23.76377],[37.99284,23.76215],[37.99249,23.76136],[37.99184,23.76029],[37.991,23.75938],[37.98974,23.75858],[37.9835,23.75653],[37.98224,23.75607],[37.98175,23.75578],[37.97986,23.75398],[37.97801,23.75186],[37.97744,23.75101],[37.97684,23.74976],[37.97648,23.7487],[37.97448,23.74046],[37.97448,23.73886],[37.97488,23.7357]],"stops":[["ΑΕΡΟΔΡΟΜΙΟ","AIRPORT",37.93695,23.94462,0.0],["ΚΟΡΩΠΙ","KOROPI",37.913,23.89576,0.182],["ΚΑΝΤΖΑ","KANTZA",37.98374,23.86983,0.444],["ΠΑΛΛΗΝΗ","PALLINI",38.00553,23.86961,0.521],["Δ. ΠΛΑΚΕΝΤΙΑΣ","D. PLAKENTIAS",38.02424,23.83346,0.655],["ΧΑΛΑΝΔΡΙ","CHALANDRI",38.02177,23.82115,0.69],["ΑΓΙΑ ΠΑΡΑΣΚΕΥΗ","AGIA PARASKEYI",38.01712,23.8125,0.72],["ΝΟΜΙΣΜΑΤΟΚΟΠΕΙΟ","NOMISMATOKOPEIO",38.0091,23.8058,0.753],["ΧΟΛΑΡΓΟΣ","CHOLARGOS",38.00471,23.7945,0.788],["ΕΘΝΙΚΗ ΑΜΥΝΑ","ETHNIKI AMYNA",38.00005,23.78576,0.817],["ΚΑΤΕΧΑΚΗ","KATECHAKI",37.99329,23.77612,0.852],["ΠΑΝΟΡΜΟΥ","PANORMOU",37.99316,23.76346,0.89],["ΑΜΠΕΛΟΚΗΠΟΙ","AMPELOKIPOI",37.9872,23.75774,0.917],["ΜΕΓΑΡΟ ΜΟΥΣΙΚΗΣ","MEGARO MOUSIKIS",37.97913,23.75315,0.948],["ΕΥΑΓΓΕΛΙΣΜΟΣ","EYAGGELISMOS",37.97616,23.74738,0.967],["ΣΥΝΤΑΓΜΑ","SYNTAGMA",37.97488,23.7357,1.0]],"km":32.2},"m3_mon":{"line":"m3","pts":[[37.93688,23.94473],[37.91779,23.92656],[37.9168,23.92545],[37.916,23.92429],[37.91524,23.92277],[37.91472,23.92129],[37.9132,23.91393],[37.91255,23.91162],[37.91185,23.90986],[37.90949,23.90493],[37.90857,23.90252],[37.90845,23.90151],[37.90855,23.90044],[37.90888,23.8995],[37.90934,23.89878],[37.91006,23.89808],[37.91341,23.89543],[37.92292,23.88977],[37.926,23.8883],[37.92957,23.88712],[37.93237,23.88656],[37.93565,23.88625],[37.95905,23.88626],[37.96095,23.88603],[37.96322,23.88538],[37.96541,23.8843],[37.96748,23.88281],[37.96874,23.88163],[37.97838,23.87161],[37.9796,23.87069],[37.98122,23.86998],[37.98259,23.86975],[37.98417,23.86986],[37.99188,23.87237],[37.99347,23.87265],[37.99476,23.87266],[37.99596,23.87244],[38.0044,23.87001],[38.00804,23.86872],[38.01273,23.86783],[38.01467,23.8671],[38.01652,23.86584],[38.01796,23.86433],[38.01864,23.86337],[38.01928,23.86227],[38.02014,23.86015],[38.02052,23.85875],[38.02081,23.85713],[38.02173,23.85056],[38.022,23.84729],[38.02294,23.84125],[38.02336,23.83943],[38.02456,23.83691],[38.02469,23.83646],[38.02475,23.83592],[38.02465,23.83486],[38.02346,23.83079],[38.02309,23.82818],[38.02118,23.81798],[38.02063,23.81645],[38.01999,23.81548],[38.01712,23.8125],[38.01475,23.81085],[38.01122,23.80819],[38.01001,23.80715],[38.00934,23.80631],[38.00846,23.80438],[38.00724,23.80115],[38.00686,23.7992],[38.00561,23.79575],[38.00249,23.7914],[38.00215,23.79066],[38.00108,23.78751],[38.0002,23.78598],[37.99917,23.78449],[37.99724,23.78207],[37.99649,23.781],[37.99493,23.77838],[37.99341,23.77631],[37.99246,23.77478],[37.99151,23.77241],[37.99146,23.77167],[37.99153,23.77086],[37.99179,23.77004],[37.99287,23.76757],[37.99304,23.76708],[37.99322,23.76595],[37.99328,23.76487],[37.99323,23.76377],[37.99284,23.76215],[37.99249,23.76136],[37.99153,23.75991],[37.99049,23.759],[37.98974,23.75858],[37.9835,23.75653],[37.98224,23.75607],[37.98175,23.75578],[37.97986,23.75398],[37.97801,23.75186],[37.97714,23.75046],[37.97648,23.7487],[37.97448,23.74046],[37.97444,23.73978],[37.97448,23.73886],[37.97501,23.73468],[37.97591,23.73196],[37.97674,23.72574]],"stops":[["ΑΕΡΟΔΡΟΜΙΟ","AIRPORT",37.93695,23.94462,0.0],["ΚΟΡΩΠΙ","KOROPI",37.913,23.89576,0.177],["ΚΑΝΤΖΑ","KANTZA",37.98374,23.86983,0.432],["ΠΑΛΛΗΝΗ","PALLINI",38.00553,23.86961,0.506],["Δ. ΠΛΑΚΕΝΤΙΑΣ","D. PLAKENTIAS",38.02424,23.83346,0.638],["ΧΑΛΑΝΔΡΙ","CHALANDRI",38.02177,23.82115,0.671],["ΑΓΙΑ ΠΑΡΑΣΚΕΥΗ","AGIA PARASKEYI",38.01712,23.8125,0.7],["ΝΟΜΙΣΜΑΤΟΚΟΠΕΙΟ","NOMISMATOKOPEIO",38.0091,23.8058,0.733],["ΧΟΛΑΡΓΟΣ","CHOLARGOS",38.00471,23.7945,0.766],["ΕΘΝΙΚΗ ΑΜΥΝΑ","ETHNIKI AMYNA",38.00005,23.78576,0.794],["ΚΑΤΕΧΑΚΗ","KATECHAKI",37.99329,23.77612,0.829],["ΠΑΝΟΡΜΟΥ","PANORMOU",37.99316,23.76346,0.865],["ΑΜΠΕΛΟΚΗΠΟΙ","AMPELOKIPOI",37.9872,23.75774,0.892],["ΜΕΓΑΡΟ ΜΟΥΣΙΚΗΣ","MEGARO MOUSIKIS",37.97913,23.75315,0.922],["ΕΥΑΓΓΕΛΙΣΜΟΣ","EYAGGELISMOS",37.97616,23.74738,0.941],["ΣΥΝΤΑΓΜΑ","SYNTAGMA",37.97488,23.7357,0.973],["ΜΟΝΑΣΤΗΡΑΚΙ","MONASTIRAKI",37.97674,23.72576,1.0]],"km":33.1},"m3_pir":{"line":"m3","pts":[[37.93688,23.94473],[37.91779,23.92656],[37.9168,23.92545],[37.916,23.92429],[37.91524,23.92277],[37.91472,23.92129],[37.9132,23.91393],[37.91255,23.91162],[37.91185,23.90986],[37.90949,23.90493],[37.90857,23.90252],[37.90845,23.90151],[37.90855,23.90044],[37.90888,23.8995],[37.90934,23.89878],[37.91006,23.89808],[37.91341,23.89543],[37.92292,23.88977],[37.926,23.8883],[37.92957,23.88712],[37.93237,23.88656],[37.93565,23.88625],[37.95905,23.88626],[37.96095,23.88603],[37.96322,23.88538],[37.96541,23.8843],[37.96748,23.88281],[37.96874,23.88163],[37.97838,23.87161],[37.9796,23.87069],[37.98122,23.86998],[37.98259,23.86975],[37.98417,23.86986],[37.99188,23.87237],[37.99347,23.87265],[37.99476,23.87266],[37.99596,23.87244],[38.0044,23.87001],[38.00804,23.86872],[38.01273,23.86783],[38.01467,23.8671],[38.01652,23.86584],[38.01796,23.86433],[38.01864,23.86337],[38.01928,23.86227],[38.02014,23.86015],[38.02052,23.85875],[38.02081,23.85713],[38.02173,23.85056],[38.022,23.84729],[38.02294,23.84125],[38.02336,23.83943],[38.02456,23.83691],[38.02475,23.83592],[38.02465,23.83486],[38.02346,23.83079],[38.02309,23.82818],[38.02118,23.81798],[38.02063,23.81645],[38.01999,23.81548],[38.01712,23.8125],[38.01475,23.81085],[38.01122,23.80819],[38.01001,23.80715],[38.00934,23.80631],[38.00846,23.80438],[38.00724,23.80115],[38.00686,23.7992],[38.00561,23.79575],[38.00249,23.7914],[38.00215,23.79066],[38.00108,23.78751],[38.0002,23.78598],[37.99917,23.78449],[37.99724,23.78207],[37.99649,23.781],[37.99493,23.77838],[37.99341,23.77631],[37.99246,23.77478],[37.99151,23.77241],[37.99146,23.77167],[37.99153,23.77086],[37.99179,23.77004],[37.99287,23.76757],[37.99304,23.76708],[37.99322,23.76595],[37.99328,23.76487],[37.99323,23.76377],[37.99284,23.76215],[37.99249,23.76136],[37.99153,23.75991],[37.99049,23.759],[37.98974,23.75858],[37.9835,23.75653],[37.98224,23.75607],[37.98175,23.75578],[37.97986,23.75398],[37.97801,23.75186],[37.97714,23.75046],[37.97648,23.7487],[37.97448,23.74046],[37.97448,23.73886],[37.97501,23.73468],[37.97591,23.73196],[37.97662,23.72671],[37.97766,23.71825],[37.97773,23.71726],[37.97762,23.715],[37.97787,23.71369],[37.97907,23.71001],[37.98012,23.7081],[37.98089,23.70742],[37.98249,23.7065],[37.98309,23.70577],[37.98427,23.70311],[37.98678,23.6969],[37.98718,23.69568],[37.98847,23.69061],[37.9891,23.68906],[37.99015,23.68699],[37.99153,23.68119],[37.99242,23.67813],[37.99423,23.67436],[37.99664,23.66867],[37.99715,23.66491],[37.9971,23.66391],[37.99684,23.66297],[37.99656,23.6624],[37.99601,23.66169],[37.99374,23.66015],[37.99244,23.65972],[37.98894,23.65919],[37.98725,23.65866],[37.98477,23.65703],[37.98206,23.65542],[37.98126,23.65488],[37.98005,23.65376],[37.97666,23.65],[37.97569,23.64879],[37.97505,23.64823],[37.97447,23.64791],[37.97321,23.64778],[37.97257,23.64793],[37.96897,23.64963],[37.96833,23.64967],[37.9677,23.64954],[37.96716,23.64921],[37.96669,23.64873],[37.96449,23.64553],[37.96379,23.64401],[37.96326,23.64234],[37.96286,23.6414],[37.96247,23.6407],[37.9616,23.63993],[37.96113,23.63977],[37.95705,23.63996],[37.9563,23.64017],[37.95313,23.64174],[37.9523,23.64202],[37.95161,23.64216],[37.94809,23.64233]],"stops":[["ΑΕΡΟΔΡΟΜΙΟ","AIRPORT",37.93695,23.94462,0.0],["ΚΟΡΩΠΙ","KOROPI",37.913,23.89576,0.129],["ΚΑΝΤΖΑ","KANTZA",37.98374,23.86983,0.314],["ΠΑΛΛΗΝΗ","PALLINI",38.00553,23.86961,0.368],["Δ. ΠΛΑΚΕΝΤΙΑΣ","D. PLAKENTIAS",38.02424,23.83346,0.464],["ΧΑΛΑΝΔΡΙ","CHALANDRI",38.02177,23.82115,0.488],["ΑΓΙΑ ΠΑΡΑΣΚΕΥΗ","AGIA PARASKEYI",38.01712,23.8125,0.509],["ΝΟΜΙΣΜΑΤΟΚΟΠΕΙΟ","NOMISMATOKOPEIO",38.0091,23.8058,0.533],["ΧΟΛΑΡΓΟΣ","CHOLARGOS",38.00471,23.7945,0.557],["ΕΘΝΙΚΗ ΑΜΥΝΑ","ETHNIKI AMYNA",38.00005,23.78576,0.578],["ΚΑΤΕΧΑΚΗ","KATECHAKI",37.99329,23.77612,0.603],["ΠΑΝΟΡΜΟΥ","PANORMOU",37.99316,23.76346,0.629],["ΑΜΠΕΛΟΚΗΠΟΙ","AMPELOKIPOI",37.9872,23.75774,0.649],["ΜΕΓΑΡΟ ΜΟΥΣΙΚΗΣ","MEGARO MOUSIKIS",37.97913,23.75315,0.671],["ΕΥΑΓΓΕΛΙΣΜΟΣ","EYAGGELISMOS",37.97616,23.74738,0.684],["ΣΥΝΤΑΓΜΑ","SYNTAGMA",37.97488,23.7357,0.708],["ΜΟΝΑΣΤΗΡΑΚΙ","MONASTIRAKI",37.97674,23.72574,0.727],["ΚΕΡΑΜΙΚΟΣ","KERAMIKOS",37.97861,23.71143,0.756],["ΕΛΑΙΩΝΑΣ","ELAIONAS",37.98759,23.69405,0.797],["ΑΙΓΑΛΕΩ","AIGALEO",37.99143,23.68161,0.823],["ΑΓΙΑ ΜΑΡΙΝΑ","AGIA MARINA",37.99678,23.66767,0.853],["ΑΓΙΑ ΒΑΡΒΑΡΑ","AGIA VARVARA",37.98995,23.65934,0.881],["ΚΟΡΥΔΑΛΛΟΣ","KORYDALLOS",37.97704,23.65042,0.917],["ΝΙΚΑΙΑ","NIKAIA",37.96573,23.64733,0.949],["ΜΑΝΙΑΤΙΚΑ","MANIATIKA",37.95956,23.63985,0.971],["ΠΕΙΡΑΙΑΣ","PIRAEUS",37.94809,23.64233,1.0]],"km":45.5},"m2_akr":{"line":"m2","pts":[[37.97512,23.73559],[37.97335,23.73503],[37.97246,23.73457],[37.97191,23.734],[37.9716,23.7335],[37.97081,23.73134],[37.97049,23.73076],[37.97011,23.73031],[37.96959,23.72991],[37.96878,23.72958]],"stops":[["ΣΥΝΤΑΓΜΑ","SYNTAGMA",37.97512,23.73559,0.0],["ΑΚΡΟΠΟΛΗ","AKROPOLI",37.96878,23.72958,1.0]],"km":0.9},"m1_pir":{"line":"m1","pts":[[37.97617,23.72554],[37.97577,23.72467],[37.97575,23.72361],[37.97595,23.7224],[37.97665,23.72066],[37.97722,23.71879],[37.97736,23.71803],[37.97729,23.7166],[37.97678,23.71492],[37.97586,23.71357],[37.97454,23.71249],[37.96598,23.70771],[37.96492,23.70673],[37.96323,23.70475],[37.96257,23.70383],[37.96221,23.70301],[37.95682,23.68543],[37.95236,23.67139],[37.95167,23.67025],[37.9508,23.66932],[37.94579,23.66634],[37.94542,23.66593],[37.94455,23.66446],[37.94434,23.66321],[37.94456,23.66195],[37.94485,23.66137],[37.94753,23.65728],[37.94788,23.65643],[37.94834,23.65456],[37.94866,23.65234],[37.94869,23.6514],[37.94861,23.6506],[37.94798,23.6475],[37.94802,23.64325]],"stops":[["ΜΟΝΑΣΤΗΡΑΚΙ","MONASTIRAKI",37.97617,23.72554,0.0],["ΘΗΣΕΙΟ","THISEIO",37.97665,23.72066,0.051],["ΠΕΤΡΑΛΩΝΑ","PETRALONA",37.96864,23.70919,0.225],["ΤΑΥΡΟΣ","TAYROS",37.9624,23.70343,0.322],["ΚΑΛΛΙΘΕΑ","KALLITHEA",37.96046,23.6973,0.386],["ΜΟΣΧΑΤΟ","MOSCHATO",37.95501,23.67972,0.57],["ΦΑΛΗΡΟ","FALIRO",37.945,23.66522,0.768],["ΠΕΙΡΑΙΑΣ","PIRAEUS",37.94802,23.64325,1.0]],"km":9.0},"rail_lar":{"line":"rail","pts":[[37.93695,23.94462],[37.93449,23.94243],[37.91796,23.92666],[37.91663,23.92512],[37.91606,23.92424],[37.91556,23.9233],[37.9148,23.92124],[37.91319,23.91353],[37.91254,23.9114],[37.91168,23.9094],[37.90936,23.90452],[37.9086,23.90246],[37.90849,23.90133],[37.90865,23.90022],[37.90908,23.89922],[37.90973,23.89844],[37.91358,23.89549],[37.91678,23.89342],[37.92166,23.89051],[37.92498,23.88874],[37.92669,23.88803],[37.9293,23.88718],[37.93196,23.88662],[37.93554,23.88625],[37.95893,23.88626],[37.96072,23.88608],[37.96335,23.88533],[37.96584,23.88403],[37.96739,23.88288],[37.96884,23.88153],[37.97859,23.87142],[37.98018,23.87037],[37.98104,23.87003],[37.98192,23.86982],[37.98372,23.86979],[37.9846,23.86997],[37.99244,23.8725],[37.99424,23.87268],[37.99513,23.87261],[38.00391,23.87015],[38.00825,23.86868],[38.01182,23.86803],[38.01358,23.86759],[38.01526,23.86679],[38.0168,23.86562],[38.01751,23.86491],[38.01875,23.86326],[38.01974,23.86136],[38.02046,23.85927],[38.0209,23.85706],[38.0234,23.83908],[38.02387,23.83687],[38.02489,23.83371],[38.02579,23.83173],[38.02743,23.82901],[38.03607,23.81903],[38.0373,23.81736],[38.03783,23.81645],[38.03873,23.81447],[38.03977,23.81131],[38.0421,23.80388],[38.0458,23.79101],[38.0462,23.78999],[38.04726,23.78814],[38.0535,23.77841],[38.05513,23.77567],[38.05661,23.77281],[38.05748,23.77081],[38.05942,23.76566],[38.05984,23.76344],[38.06013,23.7566],[38.06025,23.75547],[38.06078,23.75329],[38.06455,23.74168],[38.06548,23.73632],[38.06373,23.73578],[38.05949,23.73388],[38.05862,23.7336],[38.0533,23.73251],[38.04534,23.73066],[38.04449,23.73028],[38.04041,23.72787],[38.03872,23.7271],[38.03699,23.7265],[38.03617,23.72603],[38.03025,23.72084],[38.02945,23.72032],[38.02859,23.72003],[38.02503,23.71931],[38.02328,23.71881],[38.0206,23.71842],[38.017,23.71828],[38.01611,23.71834],[38.01524,23.71861],[38.00925,23.72107],[38.00837,23.72131],[38.00747,23.7214],[38.00388,23.72111],[37.99942,23.72047],[37.99493,23.72058],[37.99292,23.72002]],"stops":[["ΑΕΡΟΔΡΟΜΙΟ","AIRPORT",37.93695,23.94462,0.0],["ΚΟΡΩΠΙ","KOROPI",37.91337,23.89565,0.15],["ΠΑΙΑΝΙΑ-ΚΑΝΤΖΑ","PEANIA-KANTZA",37.98398,23.86984,0.364],["ΠΑΛΛΗΝΗ","PALLINI",38.00549,23.86962,0.426],["ΔΟΥΚΙΣΣΗΣ ΠΛΑΚΕΝΤΙΑΣ","DOUKISSIS PLAKENTIAS",38.0247,23.83431,0.534],["ΠΕΝΤΕΛΗΣ","PENTELIS",38.03344,23.82207,0.571],["ΚΗΦΙΣΙΑΣ","KIFISIAS",38.04219,23.80355,0.62],["ΝΕΡΑΤΖΙΩΤΙΣΣΑ","NERATZIOTISSA",38.04517,23.79321,0.645],["ΗΡΑΚΛΕΙΟ","IRAKLIO",38.05723,23.77138,0.704],["ΜΕΤΑΜΟΡΦΩΣΗ","METAMORFOSI",38.06022,23.75572,0.741],["ΣΙΔΗΡΟΔΡΟΜΙΚΟΣ ΚΕΝΤΡΟ ΑΧΑΡΝΩΝ (ΣΚΑ)","ACHARNAI RAILWAY CENTER",38.06536,23.73702,0.785],["ΚΑΤΩ ΑΧΑΡΝΑΙ","KATO ACHARNAI",38.05418,23.73269,0.82],["ΠΥΡΓΟΣ ΒΑΙΛΙΣΣΗΣ","PYRGOS VASILISSIS",38.03969,23.72754,0.862],["ΑΓ. ΑΝΑΡΓΥΡΟΙ","AG. ANARGYROI",38.02184,23.7186,0.917],["ΣΤΑΘΜΟΣ ΛΑΡΙΣΗΣ","ATHENS (LARISSA)",37.99292,23.72002,1.0]],"km":39.3}};
const GEO_XFER={m2_akr:{xfer:4,mins:2},m1_pir:{xfer:5,mins:15}};
const GEO_LINE={metro:"m3",rail:"rail",bus:"bus"};
const GEO_BADGE={m3:"M3",m2:"M2",m1:"M1",rail:"Π",walk:""};
const geoBadge=l=>l==="rail"?(JL_LANG==="el"?"ΠΡΟ":"RAIL"):GEO_BADGE[l];
let RMAP_OPEN=null, RMAP_SEL=null, RMAP_DEST=null;
const STOPS_OPEN=new Set();
function geoFor(e,o,destPin,at){
  if(!e.geo||!e.geo.length||typeof ROUTE_GEO==="undefined") return null;
  const walk=Number(e.walkAfter)||0, total=rideMinutes(o,at,e.destinationId);
  const later=e.geo.slice(1).reduce((a,k)=>a+(GEO_XFER[k]?GEO_XFER[k].xfer+GEO_XFER[k].mins:0),0);
  const legs=[];
  e.geo.forEach((k,i)=>{
    const prev=legs[legs.length-1], last=prev?prev.rows[prev.rows.length-1]:null;
    if(k==="walk"){ if(!last) return; legs.push({line:"walk",mins:walk,pts:[[last[2],last[3]],destPin],rows:[last,[tr(e.destTitle||""),e.destTitle||"",destPin[0],destPin[1],last[4]+walk]]}); return; }
    const g=ROUTE_GEO[k]; if(!g) return;
    const ride=i===0?Math.max(10,total-walk-later):GEO_XFER[k].mins, base=i===0?0:last[4]+(GEO_XFER[k]?GEO_XFER[k].xfer:0);
    const rows=g.stops.map((q,j)=>[q[0],q[1],q[2],q[3],j===0&&i===0?0:Math.max(1,Math.round(base+q[4]*ride))]);
    if(i>0&&last) rows[0]=last;
    legs.push({line:g.line,pts:g.pts,rows});
  });
  return legs.length?legs:null;
}
const rmT=(el,en)=>JL_LANG==="el"?el:en;
const lineVar=l=>`var(--ln-${l})`;
function rkId(key){ return "rk-"+String(key).replace(/[^a-z0-9]/gi,"-"); }
function routeExtras(e,o,r){
  if(!e.geo||!e.key) return "";
  const legs=e._legs; if(!legs) return "";
  const open=STOPS_OPEN.has(e.key);
  let rows="", n=0;
  legs.forEach((lg,li)=>{
    const list=li?lg.rows.slice(1):lg.rows;
    if(li) rows+=`<li class="xfer" style="--lc:${lineVar(lg.line)}"><span class="t"></span><span class="d"></span><span class="n">${lg.line==="walk"?rmT(`περπάτημα ~${lg.mins}′`,`walk ~${lg.mins}′`):rmT("αλλαγή → ","change → ")+GEO_BADGE[lg.line]}</span></li>`;
    list.forEach((q,j)=>{ const first=li===0&&j===0, last=li===legs.length-1&&j===list.length-1; n++;
      rows+=`<li class="${first?"first ":""}${last?"last ":""}${lg.line==="walk"?"walk":""}" style="--lc:${lineVar(lg.line)}"><span class="t">${first?"0":"~"+q[4]}′</span><span class="d"></span><span class="n">${JL_LANG==="el"?q[0]:q[1]}</span></li>`; });
  });
  return `<div class="rx"><details class="rx-stops" data-k="${e.key}"${open?" open":""}><summary>${rmT("Στάσεις","Stops")} (${n})</summary><ol class="stoplist">${rows}</ol></details><button type="button" class="rx-map" data-k="${e.key}">${rmT("Στον χάρτη","On the map")} ↑</button></div>`;
}
function wireRouteExtras(code){
  document.querySelectorAll(".rx-stops").forEach(d=>d.ontoggle=()=>{ if(d.open) STOPS_OPEN.add(d.dataset.k); else STOPS_OPEN.delete(d.dataset.k); });
  document.querySelectorAll(".rx-map").forEach(b=>b.onclick=()=>{ RMAP_SEL=b.dataset.k; RMAP_OPEN=true; const m=document.getElementById("rmap"); if(m){ m.open=true; drawRouteMap(code); m.scrollIntoView({behavior:"smooth",block:"start"}); } });
}
function rmapGoto(code,key){
  RMAP_SEL=key; drawRouteMap(code);
  let el=document.getElementById(rkId(key));
  if(el && el.classList.contains("alt-item") && !el.classList.contains("open")){ ALT_OPEN=true; const nm=el.querySelector(".alt-row"); if(nm) ALT_ROWS_OPEN.add(decodeURIComponent(nm.dataset.alt||"")); renderDest(code); el=document.getElementById(rkId(key)); }
  if(el){ el.scrollIntoView({behavior:"smooth",block:"start"}); el.classList.add("rk-flash"); setTimeout(()=>el.classList.remove("rk-flash"),1500); }
}
let RMAP_ROWS=[], RMAP_CODE=null;
function renderRouteMap(code,cur,rows){
  const box=document.getElementById("rmap"); if(!box) return;
  const withGeo=rows.filter(x=>x.e._legs);
  if(!withGeo.length){ box.hidden=true; return; }
  box.hidden=false; RMAP_ROWS=rows; RMAP_CODE=code;
  if(RMAP_DEST!==cur.id){ RMAP_DEST=cur.id; RMAP_SEL=null; }
  if(RMAP_OPEN===null) RMAP_OPEN=window.innerWidth>=900;
  if(!box.dataset.built){
    box.innerHTML=`<summary><span class="rm-t">${rmT("Διαδρομές στον χάρτη","Routes on the map")}</span><span class="rm-dots"></span><span class="rm-chev"></span></summary><div class="rm-fig" id="rm-fig"></div><div class="rm-legend" id="rm-legend"></div>`;
    box.open=RMAP_OPEN; box.ontoggle=()=>{ RMAP_OPEN=box.open; if(box.open){ drawRouteMap(code); if(RM_MAP) setTimeout(()=>RM_MAP.invalidateSize(),50); } };
    box.dataset.built="1";
  }
  box.querySelector(".rm-dots").innerHTML=withGeo.map(x=>`<i style="background:${lineVar(x.e._legs[0].line)}"></i>`).join("");
  const taxi=rows.find(x=>x.o.mode==="taxi");
  document.getElementById("rm-legend").innerHTML=withGeo.map(x=>`<button type="button" class="rm-lg${RMAP_SEL===x.e.key?" on":""}" data-k="${x.e.key}"><i style="background:${lineVar(x.e._legs[0].line)}"></i><span><b>${tr(x.o.name||"")}${x.e.geo.length>1?(x.e.geo[1]==="walk"?rmT(" + περπάτημα"," + walk"):" → "+GEO_BADGE[x.e._legs[1].line]):""}</b><small>${x.o.price||""} · ~${Math.round(rideMinutes(x.o,x.r.depDate||x.r.selected||nowGR(),x.e.destinationId))}′</small></span></button>`).join("")
    +(taxi?`<button type="button" class="rm-lg" data-k="${taxi.e.key}"><i style="background:var(--muted)"></i><span><b>${tr(taxi.o.name||"Taxi")}</b><small>${taxi.o.price||""} · ${rmT("πόρτα-πόρτα","door to door")}</small></span></button>`:"");
  document.querySelectorAll(".rm-lg").forEach(b=>b.onclick=()=>rmapGoto(code,b.dataset.k));
  drawRouteMap(code);
}
/* Basemap: Leaflet (self-hosted, lazy-loaded when the map is first opened) + OpenStreetMap standard tiles
   (no API key; OSM tile usage policy: low traffic, attribution, no bulk download). CARTO now needs a key. */
let RM_L=null, RM_MAP=null, RM_TILES=null, RM_LAYER=null, RM_FIT=null, RM_LOADING=null, RM_THEME=null;
function rmTheme(){ const t=document.documentElement.getAttribute("data-theme"); return t||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"); }
function rmLoadLeaflet(){
  if(window.L) return Promise.resolve(window.L);
  if(RM_LOADING) return RM_LOADING;
  RM_LOADING=new Promise((ok,fail)=>{ const c=document.createElement("link"); c.rel="stylesheet"; c.href="/vendor/leaflet/leaflet.css"; document.head.appendChild(c);
    const s=document.createElement("script"); s.src="/vendor/leaflet/leaflet.js"; s.onerror=fail; document.head.appendChild(s);
    s.onload=()=>{ const o=document.createElement("script"); o.src="/vendor/leaflet/leaflet.polylineoffset.js"; o.onload=()=>ok(window.L); o.onerror=()=>ok(window.L); document.head.appendChild(o); }; });
  return RM_LOADING;
}
function rmSetTiles(){   // OSM standard tiles: no key; muted/darkened in CSS to match the theme (.rm-fig.dark)
  const th=rmTheme(); const fig=document.getElementById("rm-fig"); if(fig) fig.classList.toggle("dark",th==="dark");
  if(RM_TILES) return;
  RM_TILES=RM_L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,minZoom:9,
    attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}).addTo(RM_MAP);
}
function drawRouteMap(code){
  const fig=document.getElementById("rm-fig"), box=document.getElementById("rmap");
  if(!fig||!box||!box.open) return;
  if(!RM_MAP){ rmLoadLeaflet().then(L=>{ if(RM_MAP) return; RM_L=L; fig.innerHTML="";
      RM_MAP=L.map(fig,{zoomSnap:0.25,zoomControl:true,scrollWheelZoom:false,attributionControl:true,tap:true});
      RM_MAP.attributionControl.setPrefix(false); L.control.scale({imperial:false,position:"bottomleft"}).addTo(RM_MAP);
      rmSetTiles(); RM_LAYER=L.layerGroup().addTo(RM_MAP);
      new MutationObserver(rmSetTiles).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
      matchMedia("(prefers-color-scheme: dark)").addEventListener("change",rmSetTiles);
      drawRouteMap(code); }).catch(()=>{ fig.innerHTML=`<div class="rm-err">${rmT("Ο χάρτης δεν φόρτωσε.","The map didn't load.")}</div>`; });
    if(!fig.firstChild) fig.innerHTML=`<div class="rm-err">${rmT("Φόρτωση χάρτη…","Loading map…")}</div>`;
    return; }
  const L=RM_L, ap=AIRPORTS[code], cur=ap.destinations.find(x=>x.id===RMAP_DEST); if(!cur) return;
  RM_MAP.invalidateSize();
  const css=getComputedStyle(document.documentElement), cv=n=>css.getPropertyValue("--ln-"+n).trim()||"#888";
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  RM_LAYER.clearLayers();
  const withGeo=RMAP_ROWS.filter(x=>x.e._legs), pin=cur.pin.split(",").map(Number), bounds=[[GEO_AIRPORT[2],GEO_AIRPORT[3]],pin];
  const km=(a,b)=>Math.hypot((a[0]-b[0])*111,(a[1]-b[1])*88), shown=[pin];
  ap.destinations.forEach(d=>{ if(d.id===cur.id||!d.pin) return; const ll=d.pin.split(",").map(Number); if(shown.some(p=>km(p,ll)<1.6)) return; shown.push(ll);
    L.marker(ll,{icon:L.divIcon({className:"rm-pin",html:`<i></i><span>${esc(tr(d.label))}</span>`,iconSize:[10,10],iconAnchor:[5,5]}),keyboard:false})
      .on("click",()=>{ DESTSEL[code]=d.id; renderDest(code); }).addTo(RM_LAYER); });
  // shared corridors (e.g. M3 + X95 on Attiki Odos) are drawn side by side: every line gets its own pixel offset
  const n=withGeo.length, W0=4, gap=4.5, halo=rmTheme()==="dark"?"#111":"#fff";
  const off=i=>(i-(n-1)/2)*gap;
  withGeo.forEach((x,i)=>{ const dim=RMAP_SEL&&x.e.key!==RMAP_SEL;
    x.e._legs.forEach(l=>{ const ll=l.pts||l.rows.map(q=>[q[2],q[3]]); ll.forEach(p=>bounds.push(p));
      L.polyline(ll,{color:halo,weight:W0+4,opacity:dim?0.3:0.95,offset:off(i),interactive:false}).addTo(RM_LAYER); }); });
  withGeo.forEach((x,i)=>{ const sel=x.e.key===RMAP_SEL, dim=RMAP_SEL&&!sel, op=dim?0.25:1;
    x.e._legs.forEach(l=>{ const ll=l.pts||l.rows.map(q=>[q[2],q[3]]);
      L.polyline(ll,{color:cv(l.line),weight:sel?W0+1.5:W0,opacity:op,offset:off(i),dashArray:l.line==="walk"?"2 7":null,interactive:false}).addTo(RM_LAYER);
      L.polyline(ll,{color:"#000",weight:22,opacity:0,offset:off(i)}).on("click",()=>rmapGoto(code,x.e.key)).addTo(RM_LAYER); }); });
  withGeo.forEach((x,i)=>{ const dim=RMAP_SEL&&x.e.key!==RMAP_SEL, op=dim?0.25:1;
    x.e._legs.forEach(l=>{ if(l.line!=="walk") l.rows.slice(1).forEach(q=>L.circleMarker([q[2],q[3]],{radius:2.6,color:cv(l.line),weight:1.4,fillColor:"#fff",fillOpacity:op,opacity:op})
        .bindTooltip(`${esc(JL_LANG==="el"?q[0]:q[1])} · ~${q[4]}′`,{direction:"top",offset:[0,-4]}).addTo(RM_LAYER)); });
    const l0=x.e._legs[0], q=l0.rows[Math.floor(l0.rows.length*(x.o.mode==="bus"?0.6:0.45))];
    const bt=x.o.route?x.o.route.toUpperCase().replace("X",JL_LANG==="el"?"Χ":"X"):geoBadge(l0.line);
    L.marker([q[2],q[3]],{icon:L.divIcon({className:"rm-bdg",html:`<span style="background:${cv(l0.line)};opacity:${op}">${bt}</span>`,iconSize:null}),keyboard:false,zIndexOffset:x.e.key===RMAP_SEL?1000:0})
      .on("click",()=>rmapGoto(code,x.e.key)).addTo(RM_LAYER); });
  L.marker([GEO_AIRPORT[2],GEO_AIRPORT[3]],{icon:L.divIcon({className:"rm-ap",html:`<i></i><span>${rmT("Αεροδρόμιο","Airport")}</span>`,iconSize:[18,18],iconAnchor:[9,9]}),keyboard:false,interactive:false}).addTo(RM_LAYER);
  L.marker(pin,{icon:L.divIcon({className:"rm-dest",html:`<i></i><span>${esc(tr(cur.label))}</span>`,iconSize:[16,16],iconAnchor:[8,8]}),keyboard:false,interactive:false}).addTo(RM_LAYER);
  if(RM_FIT!==cur.id){ RM_FIT=cur.id; RM_MAP.fitBounds(bounds,{padding:[28,28]}); }
  document.querySelectorAll(".rm-lg").forEach(b=>b.classList.toggle("on",b.dataset.k===RMAP_SEL));
}
function initAirport(code){ ensureWalkModal(); ensureTimePicker(); const ap=AIRPORTS[code]; const rf=(ap&&ap.destinations)?renderDest:renderAirport; rf(code); loadLive(code); setInterval(()=>rf(code),15000); setInterval(()=>loadLive(code),30000); }
function tickClock(){ const el=document.getElementById("clock"); if(!el) return; const d=nowGR(); el.textContent=(JL_LANG==="el"?"τώρα ":"now ")+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")+":"+String(d.getSeconds()).padStart(2,"0"); }
if (typeof document !== "undefined" && document.getElementById("clock")) { tickClock(); setInterval(tickClock,1000); }
