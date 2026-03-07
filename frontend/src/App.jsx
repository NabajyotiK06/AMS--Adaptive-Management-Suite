import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { EmsAuthProvider } from './context/EmsAuthContext';
import { HmsAuthProvider } from './context/HmsAuthContext';
import { HmsSocketProvider } from './context/HmsSocketContext';
import './index.css';

// Landing
import LandingPage from './pages/Landing/LandingPage';

// EMS Pages
import EmsLogin from './pages/ems/EmsLogin';
import EmsRegister from './pages/ems/EmsRegister';
import EmsDashboard from './pages/ems/EmsDashboard';
import EmsEvents from './pages/ems/EmsEvents';
import EmsEventDetail from './pages/ems/EmsEventDetail';
import EmsParticipants from './pages/ems/EmsParticipants';
import EmsSettings from './pages/ems/EmsSettings';
import EmsTeam from './pages/ems/EmsTeam';
import EmsPublicTicket from './pages/ems/EmsPublicTicket';
import EmsLayout from './components/shared/EmsLayout';
import EmsPrivateRoute from './components/shared/EmsPrivateRoute';

// HMS Pages
import HmsLogin from './pages/hms/HmsLogin';
import HmsRegister from './pages/hms/HmsRegister';
import HmsDashboard from './pages/hms/HmsDashboard';
import HmsRooms from './pages/hms/HmsRooms';
import HmsGuests from './pages/hms/HmsGuests';
import HmsReservations from './pages/hms/HmsReservations';
import HmsBilling from './pages/hms/HmsBilling';
import HmsHousekeeping from './pages/hms/HmsHousekeeping';
import HmsSettings from './pages/hms/HmsSettings';
import HmsTeam from './pages/hms/HmsTeam';
import HmsLayout from './components/shared/HmsLayout';
import HmsPrivateRoute from './components/shared/HmsPrivateRoute';

function App() {
  return (
    <BrowserRouter>
      <EmsAuthProvider>
        <HmsAuthProvider>
          <HmsSocketProvider>
            <Toaster
              position="top-right"
              toastOptions={{
                style: { background: '#1e2535', color: '#f8fafc', border: '1px solid rgba(255,255,255,0.1)' },
              }}
            />
            <Routes>
              {/* Landing */}
              <Route path="/" element={<LandingPage />} />

              {/* EMS Auth */}
              <Route path="/ems/login" element={<EmsLogin />} />
              <Route path="/ems/register" element={<EmsRegister />} />
              <Route path="/ems/public/tickets/:id" element={<EmsPublicTicket />} />

              {/* EMS Protected */}
              <Route path="/ems" element={<EmsPrivateRoute><EmsLayout /></EmsPrivateRoute>}>
                <Route index element={<Navigate to="/ems/dashboard" replace />} />
                <Route path="dashboard" element={<EmsDashboard />} />
                <Route path="team" element={<EmsTeam />} />
                <Route path="events" element={<EmsEvents />} />
                <Route path="events/:id" element={<EmsEventDetail />} />
                <Route path="participants" element={<EmsParticipants />} />
                <Route path="settings" element={<EmsSettings />} />
              </Route>

              {/* HMS Auth */}
              <Route path="/hms/login" element={<HmsLogin />} />
              <Route path="/hms/register" element={<HmsRegister />} />

              {/* HMS Protected */}
              <Route path="/hms" element={<HmsPrivateRoute><HmsLayout /></HmsPrivateRoute>}>
                <Route index element={<Navigate to="/hms/dashboard" replace />} />
                <Route path="dashboard" element={<HmsDashboard />} />
                <Route path="team" element={<HmsTeam />} />
                <Route path="rooms" element={<HmsRooms />} />
                <Route path="guests" element={<HmsGuests />} />
                <Route path="reservations" element={<HmsReservations />} />
                <Route path="billing" element={<HmsBilling />} />
                <Route path="housekeeping" element={<HmsHousekeeping />} />
                <Route path="settings" element={<HmsSettings />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </HmsSocketProvider>
        </HmsAuthProvider>
      </EmsAuthProvider>
    </BrowserRouter>
  );
}

export default App;
