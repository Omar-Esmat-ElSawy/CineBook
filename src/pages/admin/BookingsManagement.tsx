import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';

interface Seat {
  id: string;
  row_number: string;
  seat_number: string;
}

interface Booking {
  id: string;
  seat_ids: string[];
  total_amount: number;
  booking_date: string;
  profiles: {
    email: string;
    full_name: string | null;
  };
  showtimes: {
    start_time: string;
    hall_name: string;
    movies: {
      title: string;
    };
  };
  seats: Seat[];
}

const BookingsManagement = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      // Fetch bookings with showtime data
      const { data: bookingsData, error: bookingsError } = await supabase
        .from('bookings')
        .select(`
          *,
          showtimes (
            start_time,
            hall_name,
            movies (title)
          )
        `)
        .order('booking_date', { ascending: false });

      if (bookingsError) throw bookingsError;

      // Fetch user profiles separately
      const userIds = [...new Set(bookingsData?.map(b => b.user_id) || [])];
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, email, full_name')
        .in('id', userIds);

      if (profilesError) throw profilesError;

      // Fetch seat details for all bookings
      const allSeatIds = bookingsData?.flatMap(b => b.seat_ids) || [];
      const { data: seatsData, error: seatsError } = await supabase
        .from('seats')
        .select('id, row_number, seat_number')
        .in('id', allSeatIds);

      if (seatsError) throw seatsError;

      // Create maps for easy lookup
      const profilesMap = new Map(profilesData?.map(p => [p.id, p]) || []);
      const seatsMap = new Map(seatsData?.map(s => [s.id, s]) || []);

      // Map profiles and seats to bookings
      const bookingsWithProfiles = bookingsData?.map(booking => ({
        ...booking,
        profiles: profilesMap.get(booking.user_id) || { email: 'Unknown', full_name: null },
        seats: booking.seat_ids.map(seatId => seatsMap.get(seatId)).filter(Boolean) as Seat[]
      })) || [];

      setBookings(bookingsWithProfiles);
    } catch (error) {
      console.error('Error fetching bookings:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-neon">All Bookings</h2>

      <div className="space-y-4">
        {loading ? (
          [...Array(5)].map((_, i) => (
            <Card key={i} className="animate-pulse glass-effect">
              <CardContent className="p-6">
                <div className="h-24 bg-muted rounded" />
              </CardContent>
            </Card>
          ))
        ) : bookings.length === 0 ? (
          <Card className="glass-effect border-neon">
            <CardContent className="p-12 text-center">
              <p className="text-muted-foreground">No bookings found</p>
            </CardContent>
          </Card>
        ) : (
          bookings.map((booking) => (
            <Card key={booking.id} className="glass-effect border-neon">
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-xl font-bold text-neon mb-1">
                        {booking.showtimes.movies.title}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        Booking ID: {booking.id.slice(0, 8)}
                      </p>
                    </div>
                    <span className="text-xl font-bold text-secondary">
                      EGP {booking.total_amount.toFixed(2)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Customer</p>
                      <p className="font-semibold">
                        {booking.profiles.full_name || 'N/A'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {booking.profiles.email}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Showtime</p>
                      <p className="font-semibold">
                        {format(new Date(booking.showtimes.start_time), 'MMM d, yyyy')}
                      </p>
                      <p className="text-xs">{format(new Date(booking.showtimes.start_time), 'h:mm a')}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Hall</p>
                      <p className="font-semibold">{booking.showtimes.hall_name}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Booked On</p>
                      <p className="font-semibold">
                        {format(new Date(booking.booking_date), 'MMM d, yyyy')}
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Seats ({booking.seats.length})</p>
                    <div className="flex flex-wrap gap-2">
                      {booking.seats.map((seat) => (
                        <Badge key={seat.id} variant="secondary">
                          {seat.row_number}{seat.seat_number}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

export default BookingsManagement;
