import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { PageHeader } from '../components/ui';

export default function Home() {
  const { user } = useAuth();
  return (
    <div>
      <PageHeader title={`G'day, ${user?.name?.split(' ')[0] || ''}`} subtitle="One shared place for customers, policies and renewals." />
      <div className="grid gap-4 sm:grid-cols-2">
        <Link to="/customers" className="card p-5 hover:border-brand-600">
          <h2 className="font-semibold">Customers & families</h2>
          <p className="mt-1 text-sm text-slate-500">Search customers by name, phone or family code.</p>
        </Link>
        <Link to="/insurers" className="card p-5 hover:border-brand-600">
          <h2 className="font-semibold">Insurers & products</h2>
          <p className="mt-1 text-sm text-slate-500">The Australian insurers we place business with.</p>
        </Link>
      </div>
    </div>
  );
}
