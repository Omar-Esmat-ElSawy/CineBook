import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Calendar, Clock, MapPin, Ticket } from 'lucide-react';
import Navbar from '@/components/Navbar';
import { format } from 'date-fns';

interface Booking {
  id: string;
  seat_ids: string[];
  total_amount: number;
  booking_date: string;
  showtimes: {
    start_time: string;
    hall_name: string;
    movies: {
      title: string;
      poster_url: string;
    };
  };
}

const Bookings = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    fetchBookings();
  }, [user]);

  const fetchBookings = async () => {
    try {
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          *,
          showtimes (
            start_time,
            hall_name,
            movies (
              title,
              poster_url
            )
          )
        `)
        .eq('user_id', user!.id)
        .order('booking_date', { ascending: false });

      if (error) throw error;
      setBookings(data || []);
    } catch (error) {
      console.error('Error fetching bookings:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-neon mb-2">My Bookings</h1>
          <p className="text-muted-foreground">View and manage your cinema tickets</p>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <Card key={i} className="animate-pulse glass-effect">
                <CardContent className="p-6">
                  <div className="h-24 bg-muted rounded" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <Card className="glass-effect border-neon">
            <CardContent className="p-12 text-center">
              <Ticket className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-xl font-semibold mb-2">No bookings yet</h3>
              <p className="text-muted-foreground">
                Start booking your favorite movies to see them here
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {bookings.map((booking) => (
              <Card key={booking.id} className="glass-effect border-neon hover:scale-102 transition-all">
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row gap-6">
                    <div className="w-full md:w-48 h-64 rounded-lg overflow-hidden">
                      <img
                        src={booking.showtimes.movies.poster_url}
                        alt={booking.showtimes.movies.title}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex-1 space-y-4">
                      <div>
                        <h3 className="text-2xl font-bold text-neon mb-2">
                          {booking.showtimes.movies.title}
                        </h3>
                        <Badge variant="secondary">Booking ID: {booking.id.slice(0, 8)}</Badge>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="flex items-center space-x-2 text-muted-foreground">
                          <Calendar className="w-5 h-5" />
                          <span>{format(new Date(booking.showtimes.start_time), 'EEEE, MMM d, yyyy')}</span>
                        </div>
                        <div className="flex items-center space-x-2 text-muted-foreground">
                          <Clock className="w-5 h-5" />
                          <span>{format(new Date(booking.showtimes.start_time), 'h:mm a')}</span>
                        </div>
                        <div className="flex items-center space-x-2 text-muted-foreground">
                          <MapPin className="w-5 h-5" />
                          <span>{booking.showtimes.hall_name}</span>
                        </div>
                        <div className="flex items-center space-x-2 text-muted-foreground">
                          <Ticket className="w-5 h-5" />
                          <span>{booking.seat_ids.length} ticket(s)</span>
                        </div>
                      </div>

                      <div>
                        <p className="text-sm text-muted-foreground mb-2">Your Seats ({booking.seat_ids.length} total)</p>
                        <p className="text-xs text-muted-foreground">Seat details available at venue</p>
                      </div>

                      <div className="flex items-center justify-between pt-4 border-t">
                        <span className="text-sm text-muted-foreground">
                          Booked on {format(new Date(booking.booking_date), 'MMM d, yyyy')}
                        </span>
                        <span className="text-2xl font-bold text-secondary">
                          EGP {booking.total_amount.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default Bookings;
