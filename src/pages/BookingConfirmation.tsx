import { useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle2 } from 'lucide-react';
import Navbar from '@/components/Navbar';
import { format } from 'date-fns';

const BookingConfirmation = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { booking, showtime } = location.state || {};

  useEffect(() => {
    if (!booking || !showtime) {
      navigate('/');
    }
  }, [booking, showtime, navigate]);

  if (!booking || !showtime) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-success/20 rounded-full mb-4 animate-scale-in">
              <CheckCircle2 className="w-12 h-12 text-success" />
            </div>
            <h1 className="text-4xl font-bold text-neon mb-2">Booking Confirmed!</h1>
            <p className="text-muted-foreground">Your tickets have been successfully booked</p>
          </div>

          <Card className="glass-effect border-neon">
            <CardHeader>
              <CardTitle>Booking Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Booking ID</p>
                <p className="font-mono text-sm bg-muted px-3 py-2 rounded">{booking.id}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Movie</p>
                  <p className="font-semibold text-neon">{showtime.movies.title}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Hall</p>
                  <p className="font-semibold">{showtime.hall_name}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Date</p>
                  <p className="font-semibold">{format(new Date(showtime.start_time), 'MMM d, yyyy')}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Time</p>
                  <p className="font-semibold">{format(new Date(showtime.start_time), 'h:mm a')}</p>
                </div>
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-2">Number of Seats</p>
                <p className="font-semibold text-lg">{booking.seat_ids.length} seats</p>
                <p className="text-xs text-muted-foreground mt-1">Seat details available at venue</p>
              </div>

              <div className="border-t pt-4">
                <div className="flex justify-between items-center text-lg">
                  <span className="font-semibold">Total Paid</span>
                  <span className="text-2xl font-bold text-secondary">
                    EGP {booking.total_amount.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="bg-accent/20 border border-accent/50 rounded-lg p-4">
                <p className="text-sm text-muted-foreground">
                  Please arrive at least 15 minutes before showtime. Present this booking ID or your registered email at the counter to collect your tickets.
                </p>
              </div>

              <div className="flex gap-4">
                <Link to="/bookings" className="flex-1">
                  <Button variant="outline" className="w-full">
                    View All Bookings
                  </Button>
                </Link>
                <Link to="/" className="flex-1">
                  <Button className="w-full">
                    Book More Tickets
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default BookingConfirmation;
