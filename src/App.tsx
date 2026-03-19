import { HashRouter, Routes, Route } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import AdminPage from '@/pages/AdminPage';
import MitarbeiterPage from '@/pages/MitarbeiterPage';
import LagerortePage from '@/pages/LagerortePage';
import WerkzeugePage from '@/pages/WerkzeugePage';
import WerkzeugzuweisungenPage from '@/pages/WerkzeugzuweisungenPage';
import WartungPage from '@/pages/WartungPage';
import WerkzeugAusgebenPage from '@/pages/WerkzeugAusgebenPage';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardOverview />} />
          <Route path="mitarbeiter" element={<MitarbeiterPage />} />
          <Route path="lagerorte" element={<LagerortePage />} />
          <Route path="werkzeuge" element={<WerkzeugePage />} />
          <Route path="werkzeugzuweisungen" element={<WerkzeugzuweisungenPage />} />
          <Route path="wartung" element={<WartungPage />} />
          <Route path="werkzeug-ausgeben" element={<WerkzeugAusgebenPage />} />
          <Route path="admin" element={<AdminPage />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}