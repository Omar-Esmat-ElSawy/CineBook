import { useEffect } from 'react';
import { useNavigate, Routes, Route, Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import Navbar from '@/components/Navbar';
import { Film, Calendar, Ticket, LayoutDashboard, Building2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import MoviesManagement from './MoviesManagement';
import ShowtimesManagement from './ShowtimesManagement';
import HallsManagement from './HallsManagement';
import BookingsManagement from './BookingsManagement';
import Overview from './Overview';

const AdminDashboard = () => {
  const { user, isAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) {
      navigate('/');
    }
  }, [user, isAdmin, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse space-y-4">
            <div className="h-12 bg-muted rounded w-1/3" />
            <div className="h-64 bg-muted rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return null;
  }

  const navItems = [
    { path: '/admin', label: 'Overview', icon: LayoutDashboard },
    { path: '/admin/movies', label: 'Movies', icon: Film },
    { path: '/admin/showtimes', label: 'Showtimes', icon: Calendar },
    { path: '/admin/halls', label: 'Halls', icon: Building2 },
    { path: '/admin/bookings', label: 'Bookings', icon: Ticket },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-neon mb-2">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage your cinema operations</p>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          <aside className="lg:w-64 space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              
              return (
                <Link key={item.path} to={item.path}>
                  <Button
                    variant={isActive ? 'default' : 'ghost'}
                    className={cn(
                      'w-full justify-start',
                      isActive && 'border-neon'
                    )}
                  >
                    <Icon className="mr-2 h-4 w-4" />
                    {item.label}
                  </Button>
                </Link>
              );
            })}
          </aside>

          <main className="flex-1">
            <Routes>
              <Route path="/" element={<Overview />} />
              <Route path="/movies" element={<MoviesManagement />} />
              <Route path="/showtimes" element={<ShowtimesManagement />} />
              <Route path="/halls" element={<HallsManagement />} />
              <Route path="/bookings" element={<BookingsManagement />} />
            </Routes>
          </main>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
