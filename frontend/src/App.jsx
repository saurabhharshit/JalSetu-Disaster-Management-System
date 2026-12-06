import React, { useState, useEffect } from 'react';
import io from 'socket.io-client';
import axios from 'axios';
import SosForm from './SosForm';
import { ShieldAlert, MapPin, Radio, Activity, CheckCircle, ExternalLink, CheckCircle2 } from 'lucide-react';
import FloodMap from './FloodMap';

// Connect to our running Node backend gateway
//const socket = io('http://localhost:5000');
const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Quick mapping dictionary matching your MySQL geo_nodes IDs
const nodeNameMap = {
    '0': 'Dheng Bridge Gauge',
    '1': 'Benibad Embankment Node',
    '2': 'Jhanjharpur Kosi Basin Station',
    '3': 'Baltara Danger Monitoring Zone',
    '4': 'Darbhanga Central Camp'
};

// Helper function to format C++ raw output string
const formatRouteOutput = (rawText) => {
    if (!rawText) return "No data returned";
    
    // If C++ reports critical failure, keep the alert text clean
    if (rawText.includes("CRITICAL_FAILURE")) {
        return <span className="text-red-400 font-bold">⚠️ CRITICAL FAILURE: No safe route available due to catastrophic flooding.</span>;
    }

    // Extract path sequence if present (e.g. "0 -> 1 -> 2 -> 4")
    if (rawText.includes("Path Sequence:")) {
        const sequenceStr = rawText.split("Path Sequence:")[1].trim();
        const nodeIds = sequenceStr.split(" -> ").map(id => id.trim());
        const mappedPath = nodeIds.map(id => nodeNameMap[id] || `Node ${id}`).join(" ➔ ");
        
        return (
            <span>
                <span className="text-emerald-400 font-bold">Safe Route Found: </span>
                {mappedPath}
            </span>
        );
    }

    return rawText;
};

function App() {
  const [nodes, setNodes] = useState([]);
  const [sosAlerts, setSosAlerts] = useState([]);
  const [liveStream, setLiveStream] = useState([]);
  const [selectedNode, setSelectedNode] = useState('1');
  const [evacuationRoute, setEvacuationRoute] = useState(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [view, setView] = useState('dashboard'); 

  const calculateEvacuationRoute = async () => {
    setIsCalculating(true);
    try {
        const response = await fetch(`http://localhost:5000/api/route/evacuate/${selectedNode}`);
        const data = await response.json();
        setEvacuationRoute(data);
    } catch (err) {
        console.error("Error fetching route from C++ engine:", err);
    } finally {
        setIsCalculating(false);
    }
};

// Handler to dispatch rescue / resolve SOS ticket with passcode verification
  const handleDispatchRescue = async (sosId) => {
    const adminKey = prompt("🔒 DISPATCH AUTHORIZATION REQUIRED\n\nEnter Control Room Operator Passcode:");

    // If operator cancels prompt or leaves it empty
    if (!adminKey) {
      return;
    }

    try {
      const response = await axios.patch(`http://localhost:5000/api/sos/${sosId}/status`, {
        status: 'DISPATCHED',
        adminKey: adminKey
      });

      if (response.data.success) {
        alert("✅ Rescue Team Dispatched successfully!");
      }
    } catch (err) {
      if (err.response && err.response.status === 401) {
        alert("⛔ ACCESS DENIED: Invalid Operator Passcode!");
      } else {
        alert("Error dispatching rescue team. Please try again.");
      }
    }
  };

// Handler to delete an SOS record
  const handleDeleteSOS = async (sosId) => {
    const adminKey = prompt("🔒 ADMIN ACTION REQUIRED\n\nEnter Passcode to Delete this Record:");
    if (!adminKey) return;

    try {
      const response = await axios.delete(`http://localhost:5000/api/sos/${sosId}`, {
        data: { adminKey }
      });

      if (response.data.success) {
        alert("🗑️ Record deleted successfully!");
      }
    } catch (err) {
      if (err.response && err.response.status === 401) {
        alert("⛔ ACCESS DENIED: Invalid Operator Passcode!");
      } else {
        alert("Error deleting record.");
      }
    }
  };

  // 1. Fetch historical/static structural infrastructure nodes on mount
  useEffect(() => {
    axios.get('http://localhost:5000/api/nodes')
      .then(res => setNodes(res.data))
      .catch(err => console.error("Error fetching map nodes:", err));

    // 📥 Function to fetch existing SOS tickets from MongoDB
  const fetchInitialSOS = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/sos');
      if (response.data.success) {
        setSosAlerts(response.data.alerts);
      }
    } catch (err) {
      console.error("Error fetching persistent SOS alerts:", err);
    }
  };

  fetchInitialSOS();

    // 2. Set up real-time event listeners from our backend WebSocket server
    socket.on('new_sos_alert', (newReport) => {
      setSosAlerts(prev => [newReport, ...prev]);
    });

    socket.on('live_telemetry_feed', (data) => {
      setLiveStream(prev => [data, ...prev].slice(0, 5)); // Keep last 5 streamed ticks
    });

    socket.on('sos_status_updated', (updatedSos) => {
      setSosAlerts(prev => prev.map(item => item._id === updatedSos._id ? updatedSos : item));
    });

    socket.on('sos_deleted', (deletedId) => {
      setSosAlerts((prevAlerts) => prevAlerts.filter((alert) => alert._id !== deletedId));
    });
    
    return () => {
      socket.off('new_sos_alert');
      socket.off('live_telemetry_feed');
      socket.off('sos_status_updated');
      socket.off('sos_deleted');
    };
  }, []);

  if (view === 'sos') {
  return <SosForm onReturnToDashboard={() => setView('dashboard')} />;
}

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans p-6">
  {/* Top Banner Control Bar */}
<header className="flex flex-wrap justify-between items-center bg-slate-950/80 border border-slate-800 rounded-xl px-5 py-3 mb-6 shadow-md backdrop-blur-md">
  <div className="flex items-center gap-2.5">
    <ShieldAlert className="text-red-500 w-5 h-5 animate-pulse" />
    <h1 className="text-base font-bold tracking-tight text-white">JalSetu</h1>
    <span className="text-xs text-slate-400 font-medium border-l border-slate-700 pl-2.5">
      Disaster Management Control Room
    </span>
  </div>

  <div className="flex items-center gap-3">
    <button
      onClick={() => setView('sos')}
      className="flex items-center gap-1.5 bg-red-950/70 hover:bg-red-900 text-red-300 border border-red-800/80 rounded-lg px-3 py-1.5 text-xs font-semibold transition shadow-sm"
    >
      <ExternalLink className="w-3.5 h-3.5" /> 
      Open Citizen SOS Form
    </button>
    <div className="flex items-center gap-2 bg-emerald-950/50 text-emerald-400 border border-emerald-800/80 rounded-lg px-3 py-1.5 text-xs font-semibold shadow-sm">
      <span className="relative flex h-2 w-2">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
      </span>
      Live Operations Connected
    </div>
  </div>
</header>
      {/* Phase 7: Dynamic GIS Map Display */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-400" /> Geospatial Operations Map (Bihar Sector)
          </h3>
          <span className="text-xs text-slate-500 font-mono">Powered by Leaflet & OpenStreetMap</span>
        </div>
        <FloodMap 
          nodes={nodes} 
          sosAlerts={sosAlerts} 
          evacuationRoute={evacuationRoute} 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Panel: Regional Infrastructure Nodes Status */}
        <div className="bg-slate-800 rounded-xl p-5 border border-slate-700 shadow-xl">
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-white-300">
            <MapPin className="w-5 h-5" /> Infrastructure State Matrix
          </h3>
          <div className="space-y-3">
            {nodes.length === 0 ? (
              <p className="text-slate-400 text-sm">Booting static mesh nodes...</p>
            ) : (
              nodes.map((node) => (
                <div key={node.id} className="flex justify-between items-center bg-slate-850 p-3 rounded-lg border border-slate-700">
                  <div>
                    <span className="text-xs font-mono text-slate-500 block">{node.id}</span>
                    <strong className="text-sm font-medium">{node.name || `Node ${node.id}`}</strong>
                  </div>
                  <span className={`px-2.5 py-1 rounded text-xs font-bold uppercase ${
                    node.status === 'flooded' ? 'bg-red-950 text-red-400 border border-red-800' : 'bg-green-955 text-green-400 border border-green-800'
                  }`}>
                    {node.status || 'Functional'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Center Panel: Active Telemetry Data Stream */}
        <div className="bg-slate-800 rounded-xl p-5 border border-slate-700 shadow-xl">
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-white-300">
            <Activity className="w-5 h-5" /> Telemetry Feed Intercept
          </h3>
          <div className="space-y-2 font-mono text-xs bg-slate-950 p-4 rounded-lg border border-slate-800 min-h-[250px] overflow-y-auto">
            {liveStream.length === 0 ? (
              <p className="text-slate-500 animate-pulse">Awaiting WebSocket socket telemetry pulse...</p>
            ) : (
              liveStream.map((log, idx) => (
                <div key={idx} className="text-cyan-400 border-b border-slate-900 pb-1">
                  &gt;&gt; [SYS_TICK] Node {log.node_id} Level reading: {log.value}m | Risk Level: {log.risk}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Panel: Incoming Emergency SOS Actions */}
        <div className="bg-slate-800 rounded-xl p-5 border border-slate-700 shadow-xl">
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-white-300">
            <ShieldAlert className="w-5 h-5" /> Real-time Citizen SOS Triage
          </h3>
          <div className="space-y-3 max-h-[400px] overflow-y-auto">
            {sosAlerts.length === 0 ? (
              <div className="text-center py-8 text-slate-500 border border-dashed border-slate-700 rounded-lg">
                No active SOS signals detected in operational sector.
              </div>
            ) : (
              sosAlerts.map((sos) => (
                <div key={sos._id} className="bg-red-950/40 border border-red-900/60 rounded-lg p-3">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-red-400 text-sm">{sos.reporterName}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold uppercase ${
                      sos.status === 'DISPATCHED' 
                        ? 'bg-emerald-900 text-emerald-300 border border-emerald-700' 
                        : 'bg-red-900 text-red-200'
                    }`}>
                      {sos.status || 'PENDING'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mb-2">"{sos.message}"</p>
                  <div className="text-[10px] text-slate-400 flex justify-between items-center border-t border-red-900/40 pt-2">
                    <div>
                      <div>Contact: {sos.contactNumber}</div>
                      <div>Loc: {sos.latitude}, {sos.longitude}</div>
                    </div>
                    {sos.status !== 'DISPATCHED' && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleDispatchRescue(sos._id)}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] px-2.5 py-1 rounded transition shadow"
                      >
                        Dispatch Rescue
                      </button>
                      <button
                        onClick={() => handleDeleteSOS(sos._id)}
                        className="bg-red-700 hover:bg-red-600 text-white font-bold text-[10px] px-2.5 py-1 rounded transition shadow ml-2"
                      >
                        Delete Record
                      </button>
                    </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
      {/* Phase 6: C++ Engine Command Interface */}
<div className="mt-6 bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-xl backdrop-blur-md">
    <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-emerald-400 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
            Pathfinder Engine
        </h3>
        <span className="text-xs font-mono bg-emerald-950 text-emerald-300 px-2.5 py-1 rounded-full border border-emerald-800/50">
            Native Execution Core
        </span>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <div>
            <label className="block text-xs text-slate-400 mb-1">Impacted Zone (Origin Node)</label>
            <select 
                value={selectedNode}
                onChange={(e) => setSelectedNode(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 text-slate-200 text-sm rounded-lg p-2.5 focus:border-emerald-500 focus:outline-none"
            >
                <option value="1">Node 1: Dheng Bridge Gauge</option>
                <option value="2">Node 2: Benibad Embankment</option>
                <option value="3">Node 3: Jhanjharpur Kosi Basin</option>
                <option value="4">Node 4: Baltara Monitoring Zone</option>
                <option value="5">Node 5: Darbhanga Central Camp</option>
            </select>
        </div>

        <button
            onClick={calculateEvacuationRoute}
            disabled={isCalculating}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-sm py-2.5 px-4 rounded-lg transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/50 disabled:opacity-50"
        >
            {isCalculating ? "Running..." : "Compute Safe Evacuation Route"}
        </button>

        <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 min-h-[42px] flex items-center">
    {evacuationRoute ? (
        <div className="text-xs font-mono text-slate-300">
            {formatRouteOutput(evacuationRoute.rawOutput || evacuationRoute.path?.join(" ➔ "))}
        </div>
    ) : (
        <span className="text-xs text-slate-500 italic">Select node and click compute to invoke C++ core...</span>
    )}
</div>
    </div>
</div>
    </div>
  );
}

export default App;