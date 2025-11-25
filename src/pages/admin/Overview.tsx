import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { Film, Calendar, Ticket, DollarSign } from 'lucide-react';

const Overview = () => {
  const [stats, setStats] = useState({
    totalMovies: 0,
    totalShowtimes: 0,
    totalBookings: 0,
    totalRevenue: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const [moviesRes, showtimesRes, bookingsRes] = await Promise.all([
        supabase.from('movies').select('id', { count: 'exact' }),
        supabase.from('showtimes').select('id', { count: 'exact' }),
        supabase.from('bookings').select('total_amount'),
      ]);

      const totalRevenue = bookingsRes.data?.reduce((sum, booking) => sum + Number(booking.total_amount), 0) || 0;

      setStats({
        totalMovies: moviesRes.count || 0,
        totalShowtimes: showtimesRes.count || 0,
        totalBookings: bookingsRes.data?.length || 0,
        totalRevenue,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: 'Total Movies',
      value: stats.totalMovies,
      icon: Film,
      color: 'text-primary',
    },
    {
      title: 'Active Showtimes',
      value: stats.totalShowtimes,
      icon: Calendar,
      color: 'text-secondary',
    },
    {
      title: 'Total Bookings',
      value: stats.totalBookings,
      icon: Ticket,
      color: 'text-accent',
    },
    {
      title: 'Total Revenue',
      value: `EGP ${stats.totalRevenue.toFixed(2)}`,
      icon: DollarSign,
      color: 'text-success',
    },
  ];

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="animate-pulse glass-effect">
            <CardHeader>
              <div className="h-6 bg-muted rounded w-1/2" />
            </CardHeader>
            <CardContent>
              <div className="h-10 bg-muted rounded" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.title} className="glass-effect border-neon">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <Icon className={`h-5 w-5 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                <div className={`text-3xl font-bold ${stat.color}`}>
                  {stat.value}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="glass-effect border-neon">
        <CardHeader>
          <CardTitle>Welcome to Admin Dashboard</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Use the navigation menu to manage movies, showtimes, and view all bookings. 
            Keep your cinema running smoothly with our comprehensive management tools.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default Overview;
