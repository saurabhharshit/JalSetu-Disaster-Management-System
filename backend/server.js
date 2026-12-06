const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mysql = require('mysql2/promise');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Initialize HTTP & WebSocket Wrapper Layer
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*", // Allows unrestricted development connection from React components
        methods: ["GET", "POST"]
    }
});

// 1. Establish Hybrid Data Storage Connectors
let mysqlPool;
async function initializeDatabases() {
    try {
        // SQL Layer for Geographical Constraints & Structured Logs
        mysqlPool = await mysql.createPool({
            host: process.env.MYSQL_HOST,
            user: process.env.MYSQL_USER,
            password: process.env.MYSQL_PASSWORD,
            database: process.env.MYSQL_DATABASE,
            waitForConnections: true,
            connectionLimit: 10
        });
        console.log("MySQL connection cluster operational.");

        // NoSQL MongoDB Layer for Dynamic Citizen Requests & Chat logs
        await mongoose.connect(process.env.MONGO_URI);
        console.log("MongoDB pipeline established successfully.");
    } catch (err) {
        console.error("Critical Database Boot Failure:", err);
    }
}
initializeDatabases();

// 2. Define Mongoose Schema for Dynamic SOS Reports
const SOSSchema = new mongoose.Schema({
    reporterName: String,
    contactNumber: String,
    latitude: String,
    longitude: String,
    message: String,
    status: { type: String, enum: ['PENDING', 'DISPATCHED', 'RESOLVED', 'pending', 'dispatched', 'resolved'], default: 'pending' },
    timestamp: { type: Date, default: Date.now }
});
const SosModel = mongoose.model('SOS', SOSSchema);
module.exports = SosModel;

// 3. REST API Routes
// Endpoint to fetch current safety status of all infrastructure elements
app.get('/api/nodes', async (req, res) => {
    try {
        const [rows] = await mysqlPool.query("SELECT * FROM geo_nodes");
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

//4. Create a new Citizen SOS Alert (Submitted from /sos mobile form)
app.post('/api/sos', async (req, res) => {
    try {
        const { reporterName, contactNumber, message, latitude, longitude } = req.body;
        
        // Save to MongoDB
        const newSOS = new SosModel({
            reporterName,
            contactNumber,
            message,
            latitude,
            longitude,
            status: 'PENDING',
            createdAt: new Date()
        });
        
        const savedSOS = await newSOS.save();

        // Real-time broadcast to control room dashboard via Socket.IO
        io.emit('new_sos_alert', savedSOS);

        res.status(201).json({ success: true, alert: savedSOS });
    } catch (err) {
        console.error("Error submitting SOS alert:", err);
        res.status(500).json({ success: false, error: err.message });
    }
});

// GET: Retrieve all persistent SOS reports on page reload
app.get('/api/sos', async (req, res) => {
    try {
        // Fetch all SOS documents sorted by newest first
        const alerts = await SosModel.find().sort({ createdAt: -1 });
        res.json({ success: true, alerts });
    } catch (err) {
        console.error("Error fetching SOS alerts:", err);
        res.status(500).json({ success: false, error: err.message });
    }
});

//5. Dispatch Rescue / Resolve SOS Alert Status
app.patch('/api/sos/:id/status', async (req, res) => {
    try {
        const { id } = req.params;
        const { status, adminKey } = req.body;

        // Define secret passcode (in production, set process.env.CONTROL_ROOM_KEY in your .env file)
        const CONTROL_ROOM_KEY = process.env.CONTROL_ROOM_KEY || '0410';

        // 🔒 Verify Operator Passcode
        if (!adminKey || adminKey !== CONTROL_ROOM_KEY) {
            return res.status(401).json({ 
                success: false, 
                error: 'Unauthorized: Invalid Control Room Operator Passcode' 
            });
        }

        const updatedSOS = await SosModel.findByIdAndUpdate(
            id,
            { status },
            { new: true }
        );

        if (!updatedSOS) {
            return res.status(404).json({ success: false, error: 'SOS record not found' });
        }

        // Broadcast status update to all connected control room dashboards
        io.emit('sos_status_updated', updatedSOS);

        res.json({ success: true, alert: updatedSOS });
    } catch (err) {
        console.error("Error updating SOS status:", err);
        res.status(500).json({ success: false, error: err.message });
    }
});

// DELETE: Remove SOS ticket from MongoDB (Protected by Admin Passcode)
app.delete('/api/sos/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { adminKey } = req.body;

        const CONTROL_ROOM_KEY = process.env.CONTROL_ROOM_KEY || '1234';

        if (!adminKey || adminKey !== CONTROL_ROOM_KEY) {
            return res.status(401).json({ 
                success: false, 
                error: 'Unauthorized: Invalid Control Room Passcode' 
            });
        }

        const deletedSOS = await SosModel.findByIdAndDelete(id);

        if (!deletedSOS) {
            return res.status(404).json({ success: false, error: 'SOS record not found' });
        }

        // Broadcast deletion event to update all open UI dashboards in real-time
        io.emit('sos_deleted', id);

        res.json({ success: true, message: 'SOS record deleted successfully' });
    } catch (err) {
        console.error("Error deleting SOS record:", err);
        res.status(500).json({ success: false, error: err.message });
    }
});

// 6. WebSocket Event Handler Architecture
io.on('connection', (socket) => {
    console.log(`Node client attached: ${socket.id}`);

    // Create a listener to poll for telemetry changes
    // This allows Python updates to push live alerts out to the map
    socket.on('broadcast_telemetry_update', (data) => {
        io.emit('live_telemetry_feed', data);
    });

    socket.on('disconnect', () => {
        console.log(`Client disconnected: ${socket.id}`);
    });
});

//7. Boot the complete system
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`JalSetu Core API Gateway running on port ${PORT}`);
});

const { exec } = require('child_process');
const path = require('path');

// Execute C++ Dijkstra Pathfinder with Dynamic Telemetry Sensor Feed
app.get('/api/route/evacuate/:sourceNodeId', async (req, res) => {
    // Convert 1-indexed UI selection to 0-indexed internal node ID
    let rawNodeId = parseInt(req.params.sourceNodeId, 10);
    let src = isNaN(rawNodeId) ? 0 : (rawNodeId >= 1 && rawNodeId <= 5 ? rawNodeId - 1 : rawNodeId);
    let dest = 4; // Destination: Darbhanga Central Camp

    const executablePath = path.join(__dirname, 'routing.exe');

    // Default blocked array for 5 nodes: [0, 0, 0, 0, 0]
    let blockedFlags = [0, 0, 0, 0, 0];

    // Fetch latest telemetry water levels from MySQL to calculate live flooded nodes
    if (mysqlPool) {
        try {
            const [logs] = await mysqlPool.query(`
                SELECT node_id, recorded_value 
                FROM telemetry_logs 
                WHERE sensor_type = 'river_level_meters' 
                ORDER BY id DESC 
                LIMIT 20
            `);

            // Flood threshold is 54.0 meters
            logs.forEach(log => {
                let idx = log.node_id - 1;
                if (idx >= 0 && idx < 5 && parseFloat(log.recorded_value) > 54.0) {
                    blockedFlags[idx] = 1;
                }
            });
        } catch (dbErr) {
            console.warn("Could not query telemetry_logs for route, using baseline flags:", dbErr.message);
        }
    }

    // Build command: routing.exe <src> <dest> <b0> <b1> <b2> <b3> <b4>
    const args = [src, dest, ...blockedFlags].join(' ');
    const command = `"${executablePath}" ${args}`;

    console.log(`Executing C++ Path Calculation: ${command}`);

    exec(command, { cwd: __dirname }, (error, stdout, stderr) => {
        if (error) {
            console.error(`C++ Execution Error: ${error.message}`);
            return res.status(500).json({
                success: false,
                error: "Execution error in C++ core",
                rawOutput: stderr || error.message
            });
        }

        const output = stdout.trim();
        console.log("C++ Engine Output:", output);

        res.json({
            success: true,
            sourceNode: src,
            targetNode: dest,
            blockedStatus: blockedFlags,
            rawOutput: output
        });
    });
});