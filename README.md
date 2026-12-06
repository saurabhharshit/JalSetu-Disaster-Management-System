# 🌊 JalSetu (जलसेतु) — Flood Disaster Management & Command Center

> **Production-grade, real-time flood monitoring, citizen triage, and automated safe evacuation routing system designed for rapid-response disaster mitigation.**

[![Vite](https://img.shields.io/badge/Frontend-React%20%2B%20Vite-61DAFB?style=flat-square&logo=react)](https://vitejs.dev/)
[![Node.js](https://img.shields.io/badge/Backend-Node.js%20%2F%20Express-339933?style=flat-square&logo=node.js)](https://nodejs.org/)
[![C++](https://img.shields.io/badge/Routing%20Engine-C%2B%2B17%20Dijkstra-00599C?style=flat-square&logo=c%2B%2B)](https://isocpp.org/)
[![Python](https://img.shields.io/badge/Analytics-Python%20%2F%20NumPy%20%2F%20Pandas-3776AB?style=flat-square&logo=python)](https://python.org/)
[![Databases](https://img.shields.io/badge/Storage-MongoDB%20%2B%20MySQL-47A248?style=flat-square&logo=mongodb)](https://mongodb.com/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](LICENSE)

---

## 📌 Executive Overview

**JalSetu** is an end-to-end Command & Control (C2) situational awareness portal designed to address seasonal flash floods and inundation across vulnerable river basins. The platform converges native pathfinding algorithms, IoT telemetry simulators, dual-layer persistent storage, and reactive WebSocket streams into a single tactical dashboard for state disaster authorities (NDRF/SDRF) and impacted citizens.

---

## 🚀 Key Features

* **Tactical Geospatial GIS Operations Map:** Integrated dark-mode Leaflet map rendering regional bridges, gauge checkpoints, and real-time citizen distress beacons.
* **C++ Dijkstra Safe Corridor Pathfinder:** Dynamically calculates the shortest non-submerged path between designated origin zones and centralized relief camps, bypassing flood barriers computed in real time.
* **Dynamic Route Polyline:** Visually plots the safe evacuation path directly on the GIS operations map as a high-visibility dashed corridor.
* **Python Telemetry Simulator & Analytics:** Emulates riverbank sensor nodes streaming hydrological depth and precipitation metrics over WebSockets, calculating rolling averages to identify choke points.
* **Dual Database Persistence (Polyglot Architecture):**
  * **MongoDB:** Ingests dynamic, unstructured citizen SOS distress reports with latitude/longitude coordinates.
  * **MySQL:** Stores relational geographic node definitions, sensor logs, and tamper-resistant administrative audit logs.
* **Admin Passcode-Protected RBAC:** Protects critical operational commands (rescue dispatch authorization, ticket purging) with secret key verification.
* **Citizen SOS Portal:** Mobile-ready emergency submission interface with one-tap HTML5 GPS auto-detection.

---

## 🛠️ Skills & Technologies Used

### **Frontend & UI/UX**
* **React 18 & Vite:** Modular single-page architecture with fast hot-module replacement.
* **Tailwind CSS:** Responsive tactical military/command-center dark design.
* **Leaflet & React-Leaflet:** GIS mapping, spatial coordinate projection, and custom SVG map markers.
* **Socket.IO Client:** Bi-directional event communication for live telemetry and alert feeds.
* **Lucide React:** High-visibility contextual action icons.

### **Backend & Systems Programming**
* **Node.js & Express:** Core REST API gateway and HTTP event-routing infrastructure.
* **C++ (GCC/MinGW):** Native algorithm implementation featuring Dijkstra’s shortest-path algorithm over dynamic adjacency cost matrices.
* **Python 3:** Data manipulation using **NumPy** and **Pandas** for sensor telemetry processing and moving-average anomaly detection.
* **Python-SocketIO Client:** Microservice-to-gateway event bridging.

### **Databases & DevOps**
* **MongoDB (Mongoose):** Dynamic schema modeling, spatial coordinates, and lifecycle management for distress tickets.
* **MySQL (mysql2/promise):** Relational schema management, pool connections, and transaction logging.
* **Git & GitHub:** Atomic feature commits, clean branching strategy, and `.gitignore` hygiene.

---

## 📂 Repository Directory Layout

```text
JalSetu/
├── backend/
│   ├── server.js                  # Express API Gateway & Socket Server
│   ├── routing.cpp                # Native C++ Dijkstra Algorithm
│   ├── routing.exe                # Compiled C++ Pathfinder Binary
│   ├── telemetry_simulator.py     # Python Sensor Metric Streamer
│   ├── analytics_engine.py        # Python Trend Analysis & Hazard Evaluator
│   ├── package.json
│   └── .env.example               # Template environment configuration
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx                # Tactical Control Room Dashboard
│   │   ├── FloodMap.jsx           # Leaflet GIS Geospatial Display
│   │   ├── SosForm.jsx            # Citizen Distress Transmission Form
│   │   ├── index.css              # Custom styling & Tailwind directives
│   │   └── main.jsx               # React DOM Entrypoint
│   ├── index.html                 # CDN and viewport declarations
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
│
├── .gitignore                     # Repository protection rules
└── README.md
```

---

## ⚙️ Local Development Setup

### 1. Prerequisites
* **Node.js** (v18+)
* **Python** (v3.10+) with `pip install mysql-connector-python pandas numpy python-socketio[client] requests`
* **C++ Compiler** (`g++` / MinGW64)
* **MongoDB** (Local instance or MongoDB Atlas)
* **MySQL Server** (Local instance on port 3306)

---

### 2. Backend Initialization

```bash
cd backend
npm install
```

Configure `backend/.env`:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/jalsetu
MYSQL_HOST=127.0.0.1
MYSQL_USER=root
MYSQL_PASSWORD=your_password
MYSQL_DATABASE=jalsetu_db
CONTROL_ROOM_KEY=1234
```

Start the API gateway:
```bash
npm start
```

---

### 3. C++ Routing Engine Compilation

Compile the native C++ routing core inside `backend/`:

```bash
# Windows (MinGW / GCC)
g++ -O3 routing.cpp -o routing.exe

# Linux / macOS
g++ -O3 routing.cpp -o routing
```

---

### 4. Telemetry & Analytics Engine Execution

Run the simulation and analytics pipelines in separate terminal instances:

```bash
# Terminal 1: Telemetry Streamer
cd backend
python telemetry_simulator.py

# Terminal 2: Hydraulic Hazard Analytics Core
cd backend
python analytics_engine.py
```

---

### 5. Frontend Initialization

```bash
cd frontend
npm install
npm run dev
```

The tactical portal will be live at `http://localhost:5173`.

---

## 🔒 Security & RBAC Implementation

Administrative triage operations in the control room (such as updating an SOS ticket status to `DISPATCHED` or purging records) require operational authorization:

* **Authorization Key:** Every privileged operation expects an `adminKey` / `CONTROL_ROOM_KEY`.
* **Tamper-Evident Audit Logging:** Actions trigger real-time updates and are logged with operator identifiers and timestamps in MySQL to ensure operational integrity.

---

## 🗺️ Field Operational Nodes (Sector Reference)

| Node ID | Infrastructure Name | Designation | Coordinates |
| :---: | :--- | :--- | :--- |
| **0** | Dheng Bridge Gauge | Vulnerable Upstream Crossing | `26.58° N, 85.50° E` |
| **1** | Benibad Embankment Node | Riverbank Ring Embankment | `26.21° N, 85.80° E` |
| **2** | Jhanjharpur Kosi Basin Station | Choke Flow Monitor | `26.26° N, 86.28° E` |
| **3** | Baltara Danger Monitoring Zone | Lowland Inundation Basin | `25.48° N, 86.68° E` |
| **4** | Darbhanga Central Camp | High-Ground Relief Staging Hub | `26.15° N, 85.89° E` |

---

## 👨‍💻 Author

**Harshit Saurabh**  
*Cloud Computing Enthusiast, Mobile App Developer, Full-Stack Developer & Data Scientist*  
* GitHub: [@saurabhharshit](https://github.com/saurabhharshit)
