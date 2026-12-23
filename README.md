# 🚀 Elevator Tracker (LiftLogger) [Prototype for presentation]

A smart elevator tracking and estimation system designed to reduce waiting time and improve user convenience in high-traffic buildings.

🌐 **Live Demo:** [https://terry52139.github.io/LiftLogger/](https://terry52139.github.io/LiftLogger/)

---

## 📌 Problem Statement

Waiting for elevators is a daily inconvenience that can lead to:

* Students being late to exams
* Professionals missing meetings
* General time inefficiency
* Reaching the elevator just after it leaves
* Entering an already full elevator

**LiftLogger** aims to solve this by allowing users to:

* View the current floor of the elevator
* Check whether it is moving **up**, **down**, or **idle**
* See whether the elevator is **empty, full, or overloaded**
* Estimate arrival time to their floor

The prototype is initially scoped for **VIT Vellore Men’s Hostel Blocks**.

---

## 🏗️ System Architecture

The system consists of two major components:

### 1️⃣ Hardware Component

The hardware system extracts elevator display and load data using:

* **Arduino Uno** (Microcontroller)
* Seven-segment LED display interfacing
* PN junction diode principles (forward & reverse bias logic)
* **ESP8266 Wi-Fi Module** (for wireless transmission)
* Elevator Load Sensor (3 states):

  * Empty
  * Full
  * Overload

#### 🔧 Working Principle

* The binary output of the seven-segment display is captured.
* The microcontroller decodes the floor number.
* Data is transmitted via ESP8266 to a web server.
* Load sensor data is transmitted alongside floor and direction data.

---

### 2️⃣ Software Component

Due to hardware access limitations, the prototype simulates:

* Random initial floor
* Initial direction of motion
* Probabilistic elevator movement
* Load sensor simulation
* Overload probability checks

Additional features:

* Auto-reset at lowest/highest floors
* Arrival time estimation
* Closed-loop correction of the speed estimate after every arrival

---

## 🔁 Closed-Loop Correction

The predictor corrects its own speed estimate. No user input is needed beyond the target floor.

1. The user enters their floor.
2. The system predicts how long each lift will take to reach it: `floors to travel × 15.6 ft ÷ estimated speed`.
3. When the lift reaches that floor, the actual time is compared with the prediction: `error = actual − predicted`.
4. The sign of the error gives the direction of the correction:
   * **Negative** (the lift was faster than predicted): raise the speed estimate
   * **Positive** (the lift was slower than predicted): lower the speed estimate
   * **Within 2 seconds**: on time, no change
5. The correction is proportional to the error and scaled by the standard deviation of the speeds (σ): `speed = speed − σ × error ÷ predicted`, never more than σ at once.
6. The signs of recent errors are remembered. If they keep alternating, the corrections are overshooting back and forth (a deadlock), so σ is halved and the memory is reset.

The first estimate is the average speed in the dataset (6.08 ft/s), and σ starts at its standard deviation (4.988 ft/s). Each lift keeps its own estimate.
In the prototype, every simulated lift has its own real speed, which the predictor is never told. The page shows the predicted time, actual time and error for recent arrivals.

## 📊 Data Preprocessing & Analysis

Elevator datasets were processed using:

* Python
* Pandas
* Google Colab

### Key Preprocessing Steps

* Filtered only **Passenger Elevators**
* Removed null travel distance values
* Replaced null speed values using moving average
* Computed:

  * Floor distance covered
  * Average floor height
  * Average speed
* Sorted by floor and speed

## 📈 Future Improvements

* Photoreceptor-based wireless floor detection
* Mobile app development
* Cloud-based scaling & reliability improvements
* Real-time production hardware deployment

## 🧠 Tech Stack

**Frontend**

* HTML
* CSS
* JavaScript
* jQuery

**Backend / Simulation**

* JavaScript probabilistic simulation

**Data & ML**

* Python
* Pandas
* Statistical estimation
* Adaptive standard deviation reduction

**Hardware (Planned)**

* Arduino Uno
* ESP8266 Wi-Fi Module
* Elevator Load Sensors


