// LiftLogger tracking page.
//
// Closed loop: every time a lift reaches the user's floor, its actual travel time is compared
// with the time that was predicted. The sign of the difference says which way to correct:
//   negative error: the lift was faster than predicted, so raise its speed estimate
//   positive error: the lift was slower than predicted, so lower its speed estimate
// Nobody has to press anything.

// Starting values from the Manhattan elevator dataset
const START_SPEED = 6.08;      // average speed, feet per second
const SPEED_SPREAD = 4.988;    // standard deviation of the speeds
const FLOOR_HEIGHT = 15.6;     // average feet per floor

const TOLERANCE = 2;           // seconds of error that still count as on time
const DEADLOCK_LENGTH = 4;     // this many alternating errors in a row is a deadlock
const MIN_SPEED = 1;           // limits for the estimate, feet per second
const MAX_SPEED = 20;

const MAX_FLOOR = 11;
const CAPACITY = 18;
const NEARLY_FULL = CAPACITY - Math.floor(0.25 * CAPACITY);
const TICK = 0.1;              // seconds of simulated time per step

let userFloor = 5;
let timesFaster = 1;

function randomInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
}

// ---------- Prediction and correction ----------

// Floors the lift still has to pass before it next reaches the target,
// including the trip to the top or bottom if it is heading the other way.
function floorsUntil(floor, direction, target) {
    if (direction === 1) {
        return target > floor ? target - floor : (MAX_FLOOR - floor) + (MAX_FLOOR - target);
    }
    return target < floor ? floor - target : floor + target;
}

function predictSeconds(floors, speed) {
    return floors * FLOOR_HEIGHT / speed;
}

// The feedback step. Returns the error in seconds: actual time minus predicted time.
function correct(lift, predicted, actual) {
    const error = actual - predicted;
    if (Math.abs(error) <= TOLERANCE) return error;

    // The correction is proportional to the error and scaled by sigma, so it is never larger than sigma.
    // A positive error lowers the speed estimate, a negative error raises it.
    const share = Math.min(1, error / predicted);
    lift.speed = Math.min(MAX_SPEED, Math.max(MIN_SPEED, lift.speed - lift.sigma * share));

    // Remember the signs. If they keep alternating, the corrections are overshooting back and forth
    // (a deadlock), so halve sigma and start the memory again.
    lift.signs.push(Math.sign(error));
    const recent = lift.signs.slice(-DEADLOCK_LENGTH);
    if (recent.length === DEADLOCK_LENGTH && recent.every((sign, i) => i === 0 || sign !== recent[i - 1])) {
        lift.sigma /= 2;
        lift.signs = [];
    }
    return error;
}

// ---------- Simulated lifts (there is no hardware connected) ----------

const lifts = [0, 1, 2, 3].map(() => {
    const floor = randomInt(0, MAX_FLOOR);
    return {
        floor,
        direction: floor === MAX_FLOOR ? -1 : floor === 0 ? 1 : Math.random() < 0.5 ? 1 : -1,
        load: randomInt(0, CAPACITY),
        // How long this lift really takes per floor. The predictor never reads this.
        realSecondsPerFloor: 2 + 2 * Math.random(),
        sinceLastFloor: 0,
        // What the predictor knows
        speed: START_SPEED,
        sigma: SPEED_SPREAD,
        signs: [],
        predicted: 0,
        elapsed: 0,
        trips: []
    };
});

function startTrip(lift) {
    lift.predicted = predictSeconds(floorsUntil(lift.floor, lift.direction, userFloor), lift.speed);
    lift.elapsed = 0;
}

function finishTrip(lift) {
    const before = lift.speed;
    const error = correct(lift, lift.predicted, lift.elapsed);
    lift.trips.unshift({ predicted: lift.predicted, actual: lift.elapsed, error, before, after: lift.speed });
    lift.trips.length = Math.min(lift.trips.length, 5);
}

function moveOneFloor(lift) {
    lift.floor += lift.direction;
    if (lift.floor === MAX_FLOOR) lift.direction = -1;
    if (lift.floor === 0) lift.direction = 1;

    if (lift.floor === MAX_FLOOR || lift.floor === 0) {
        lift.load = randomInt(0, CAPACITY);
    } else if (Math.random() < 0.3) {
        // Some people get off, some get on
        lift.load -= randomInt(0, lift.load);
        lift.load += randomInt(0, CAPACITY - lift.load);
    }
}

function tick(lift) {
    lift.elapsed += TICK;
    lift.sinceLastFloor += TICK;
    if (lift.sinceLastFloor < lift.realSecondsPerFloor) return;

    lift.sinceLastFloor -= lift.realSecondsPerFloor;
    moveOneFloor(lift);
    if (lift.floor === userFloor) {
        finishTrip(lift);
        startTrip(lift);
    }
}

// ---------- Page ----------

function describe(trip) {
    const seconds = Math.abs(trip.error).toFixed(1);
    if (trip.before === trip.after) return 'Last arrival was on time, so the estimate stays at ' + trip.after.toFixed(1) + ' ft/s.';
    return trip.error < 0
        ? 'Last arrival was ' + seconds + ' s early. Speed estimate raised to ' + trip.after.toFixed(1) + ' ft/s.'
        : 'Last arrival was ' + seconds + ' s late. Speed estimate lowered to ' + trip.after.toFixed(1) + ' ft/s.';
}

function showTrips(lift, i) {
    $('.status' + i).text(lift.trips.length ? describe(lift.trips[0]) : 'Waiting for the first arrival at floor ' + userFloor + '.');
    $('.trips' + i).toggle(lift.trips.length > 0).find('tbody').html(lift.trips.map(trip => {
        const state = trip.before === trip.after ? 'on-time' : trip.error < 0 ? 'early' : 'late';
        return '<tr><td>' + trip.predicted.toFixed(1) + ' s</td><td>' + trip.actual.toFixed(1) + ' s</td><td class="' + state + '">' +
            (trip.error < 0 ? '\u2212' : '+') + Math.abs(trip.error).toFixed(1) + ' s</td></tr>';
    }).join(''));
}

function showLoad(load, i) {
    const people = [load > 0, load >= NEARLY_FULL, load === CAPACITY];
    const colour = load === CAPACITY ? 'lift-Overweight' : load >= NEARLY_FULL ? 'lift-Full' : 'lift-Empty';
    ['A', 'B', 'C'].forEach((letter, n) => {
        $('.person-' + letter + (i + 1)).removeClass('lift-Empty lift-Full lift-Overweight').addClass(people[n] ? colour : '');
    });
    $('.load' + i).text(load === CAPACITY ? 'Full' : load >= NEARLY_FULL ? 'Nearly full' : 'Has space');
}

function showLift(lift, i) {
    const left = lift.predicted - lift.elapsed;
    $('.arrow' + i).toggleClass('down', lift.direction === -1).attr('aria-label', lift.direction === 1 ? 'Going up' : 'Going down');
    $('.division2' + i).text(lift.floor);
    $('.division3' + i).text(Math.max(0, Math.ceil(left)) + ' s');
    $('.overdue' + i).text(left < -TOLERANCE ? Math.round(-left) + ' s behind' : '');
    showLoad(lift.load, i);
}

let shownTrips = [];
function showAll() {
    lifts.forEach((lift, i) => {
        showLift(lift, i);
        if (shownTrips[i] !== lift.trips[0]) { shownTrips[i] = lift.trips[0]; showTrips(lift, i); }
    });
}

function setFloor(floor) {
    userFloor = floor;
    // A trip that was timed for another floor says nothing about the new one, so start again.
    // What each lift has learned about its speed is kept.
    lifts.forEach((lift, i) => { startTrip(lift); showTrips(lift, i); });
    showAll();
}

$('#floor-form').on('submit', event => event.preventDefault());
$('#floor-input').on('change', function () {
    const floor = Math.min(MAX_FLOOR, Math.max(0, Math.round(Number(this.value) || 0)));
    this.value = floor;
    if (floor !== userFloor) setFloor(floor);
});
$('#faster').on('click', function () {
    timesFaster = timesFaster === 1 ? 10 : 1;
    $(this).attr('aria-pressed', timesFaster === 10).text(timesFaster === 10 ? 'Back to normal speed' : 'Run 10 times faster');
});

setFloor(userFloor);
setInterval(() => {
    for (let n = 0; n < timesFaster; n++) lifts.forEach(tick);
    showAll();
}, TICK * 1000);
