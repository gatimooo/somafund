import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import RequireAuth from './components/RequireAuth.jsx';
import RequireRole from './components/RequireRole.jsx';
import Funds from './pages/Funds.jsx';
import Saved from './pages/Saved.jsx';
import Apply from './pages/Apply.jsx';
import Applications from './pages/Applications.jsx';
import ApplicationDetail from './pages/ApplicationDetail.jsx';
import Bookings from './pages/Bookings.jsx';
import Review from './pages/Review.jsx';
import ReviewDetail from './pages/ReviewDetail.jsx';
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
        <Route path="bookings" element={<RequireAuth><Bookings /></RequireAuth>} />
        <Route path="review" element={<RequireAuth><RequireRole role="OFFICER"><Review /></RequireRole></RequireAuth>} />
        <Route path="review/:id" element={<RequireAuth><RequireRole role="OFFICER"><ReviewDetail /></RequireRole></RequireAuth>} />
        <Route path="login" element={<AuthPage mode="login" />} />
        <Route path="register" element={<AuthPage mode="register" />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
