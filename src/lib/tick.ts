// A worker. A hidden page may only look at the clock once a minute, but a worker keeps the time and wakes the page for its bells.
setInterval(() => postMessage(0), 250);
