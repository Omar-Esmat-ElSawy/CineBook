import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Armchair } from 'lucide-react';
import Navbar from '@/components/Navbar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

interface Seat {
  id: string;
  row_number: string;
  seat_number: string;
  is_booked: boolean;
}

interface Showtime {
  id: string;
  movie_id: string;
  start_time: string;
  end_time: string;
  hall_name: string;
  price: number;
  movies: {
    title: string;
  };
}

const SeatSelection = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [seats, setSeats] = useState<Seat[]>([]);
  const [showtime, setShowtime] = useState<Showtime | null>(null);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    if (id) {
      fetchShowtimeAndSeats();
    }
  }, [id, user]);

  const fetchShowtimeAndSeats = async () => {
    try {
      const { data: showtimeData, error: showtimeError } = await supabase
        .from('showtimes')
        .select('*, movies(title)')
        .eq('id', id)
        .single();

      if (showtimeError) throw showtimeError;
      setShowtime(showtimeData);

      const { data: seatsData, error: seatsError } = await supabase
        .from('seats')
        .select('*')
        .eq('showtime_id', id)
        .order('row_number', { ascending: true })
        .order('seat_number', { ascending: true });

      if (seatsError) throw seatsError;
      setSeats(seatsData || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load seat information',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleSeat = (seatId: string, isBooked: boolean) => {
    if (isBooked) return;

    setSelectedSeats((prev) =>
      prev.includes(seatId)
        ? prev.filter((id) => id !== seatId)
        : [...prev, seatId]
    );
  };

  const handleBooking = async () => {
    if (selectedSeats.length === 0) {
      toast({
        title: 'No seats selected',
        description: 'Please select at least one seat',
        variant: 'destructive',
      });
      return;
    }

    // Check if showtime has ended
    if (showtime && new Date(showtime.end_time) < new Date()) {
      toast({
        title: 'Showtime has ended',
        description: 'You cannot book seats for a showtime that has already ended',
        variant: 'destructive',
      });
      return;
    }

    setBooking(true);
    try {
      // Use secure database function to create booking and update seats atomically
      const { data, error } = await supabase.rpc('book_seats', {
        p_user_id: user!.id,
        p_showtime_id: id!,
        p_seat_ids: selectedSeats,
        p_total_amount: selectedSeats.length * (showtime?.price || 0),
      });

      if (error) throw error;

      // Fetch the booking details
      const { data: booking, error: bookingError } = await supabase
        .from('bookings')
        .select('*')
        .eq('id', data)
        .single();

      if (bookingError) throw bookingError;

      navigate('/booking/confirm', { state: { booking, showtime } });
    } catch (error: any) {
      console.error('Error booking seats:', error);
      toast({
        title: 'Booking failed',
        description: error.message || 'Failed to complete booking. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setBooking(false);
    }
  };

  const rows = [...new Set(seats.map((seat) => seat.row_number))];
  const isShowtimeEnded = showtime ? new Date(showtime.end_time) < new Date() : false;

  if (loading || !showtime) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse space-y-4">
            <div className="h-12 bg-muted rounded w-1/3" />
            <div className="h-96 bg-muted rounded" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-6">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <Card className="glass-effect border-neon">
              <CardHeader>
                <CardTitle className="text-2xl text-neon">Select Your Seats</CardTitle>
                <p className="text-muted-foreground">
                  {showtime.movies.title} - {format(new Date(showtime.start_time), 'MMM d, yyyy')} at {format(new Date(showtime.start_time), 'h:mm a')}
                </p>
                {isShowtimeEnded && (
                  <Badge variant="destructive" className="mt-2">
                    This showtime has ended
                  </Badge>
                )}
              </CardHeader>
              <CardContent>
                <div className="mb-8">
                  <div className="w-full h-2 bg-gradient-to-r from-transparent via-primary to-transparent mb-4 rounded" />
                  <p className="text-center text-sm text-muted-foreground">SCREEN</p>
                </div>

                <div className="space-y-3 mb-8">
                  {rows.map((row) => (
                    <div key={row} className="flex items-center justify-center gap-2">
                      <span className="w-8 text-center font-bold text-primary">{row}</span>
                      <div className="flex gap-2">
                        {seats
                          .filter((seat) => seat.row_number === row)
                          .map((seat) => (
                            <button
                              key={seat.id}
                              onClick={() => toggleSeat(seat.id, seat.is_booked)}
                              disabled={seat.is_booked || isShowtimeEnded}
                              className={cn(
                                'w-10 h-10 rounded-lg transition-all flex items-center justify-center',
                                seat.is_booked && 'bg-booked cursor-not-allowed opacity-50',
                                !seat.is_booked && !selectedSeats.includes(seat.id) && 'bg-success hover:scale-110',
                                selectedSeats.includes(seat.id) && 'bg-warning scale-110'
                              )}
                            >
                              <Armchair className="w-5 h-5" />
                            </button>
                          ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-center gap-8 flex-wrap">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-success rounded-lg flex items-center justify-center">
                      <Armchair className="w-4 h-4" />
                    </div>
                    <span className="text-sm">Available</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-warning rounded-lg flex items-center justify-center">
                      <Armchair className="w-4 h-4" />
                    </div>
                    <span className="text-sm">Selected</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-booked rounded-lg flex items-center justify-center opacity-50">
                      <Armchair className="w-4 h-4" />
                    </div>
                    <span className="text-sm">Booked</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-1">
            <Card className="glass-effect border-neon sticky top-24">
              <CardHeader>
                <CardTitle>Booking Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground">Movie</p>
                  <p className="font-semibold text-neon">{showtime.movies.title}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Date & Time</p>
                  <p className="font-semibold">
                    {format(new Date(showtime.start_time), 'MMM d, yyyy')} at {format(new Date(showtime.start_time), 'h:mm a')}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Hall</p>
                  <p className="font-semibold">{showtime.hall_name}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Selected Seats</p>
                  {selectedSeats.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No seats selected</p>
                  ) : (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {seats
                        .filter((seat) => selectedSeats.includes(seat.id))
                        .map((seat) => (
                          <Badge key={seat.id} variant="secondary">
                            {seat.row_number}{seat.seat_number}
                          </Badge>
                        ))}
                    </div>
                  )}
                </div>
                <div className="border-t pt-4">
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-lg font-semibold">Total</span>
                    <span className="text-2xl font-bold text-secondary">
                      EGP {(selectedSeats.length * showtime.price).toFixed(2)}
                    </span>
                  </div>
                  <Button
                    className="w-full"
                    onClick={handleBooking}
                    disabled={selectedSeats.length === 0 || booking || isShowtimeEnded}
                  >
                    {booking ? 'Processing...' : isShowtimeEnded ? 'Showtime Ended' : 'Confirm Booking'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

export default SeatSelection;
