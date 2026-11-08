import { BrowserRouter } from 'react-router-dom';
import { AdminRoutes } from './routes/AdminRoutes';

export const AdminApp = () => (
  <BrowserRouter>
    <AdminRoutes />
  </BrowserRouter>
);
