import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
export default function PaymentsPage() {
  const { user } = useAuth();
  return <Navigate to={user.role === 'landlord' ? '/billing?tab=records' : '/billing?tab=pay'} replace />;
}
