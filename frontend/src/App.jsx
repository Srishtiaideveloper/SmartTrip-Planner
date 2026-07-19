import { Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import About from './pages/About';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Showcase from './pages/Showcase';
import Destinations from './pages/Destinations';
import PlanTrip from './pages/PlanTrip';
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white transition-colors duration-300">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/login" element={<Login />} />
        <Route path="/showcase" element={<Showcase />} />

        {/* Protected Routes — redirect to /login if not authenticated */}
        <Route path="/dashboard" element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        } />
        <Route path="/destinations" element={
          <ProtectedRoute>
            <Destinations />
          </ProtectedRoute>
        } />
        <Route path="/plan" element={
          <ProtectedRoute>
            <PlanTrip />
          </ProtectedRoute>
        } />
      </Routes>
    </div>
  );
}

export default App;
