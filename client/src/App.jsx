import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import RequireAuth from './components/RequireAuth.jsx';
import Funds from './pages/Funds.jsx';
import Saved from './pages/Saved.jsx';
import Apply from './pages/Apply.jsx';
import Applications from './pages/Applications.jsx';
import ApplicationDetail from './pages/ApplicationDetail.jsx';
import AuthPage from './pages/AuthPage.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Funds />} />
        <Route path="saved" element={<Saved />} />
        <Route path="funds/:id/apply" element={<RequireAuth><Apply /></RequireAuth>} />
        <Route path="applications" element={<RequireAuth><Applications /></RequireAuth>} />
        <Route path="applications/:id" element={<RequireAuth><ApplicationDetail /></RequireAuth>} />
        <Route path="login" element={<AuthPage mode="login" />} />
        <Route path="register" element={<AuthPage mode="register" />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
