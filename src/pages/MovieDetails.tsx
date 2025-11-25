import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Calendar, Clock, Star, ArrowLeft } from 'lucide-react';
import Navbar from '@/components/Navbar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

interface Movie {
  id: string;
  title: string;
  poster_url: string;
  genre: string;
  description: string;
  duration: number;
  rating: number;
  release_date: string;
}

interface Showtime {
  id: string;
  start_time: string;
  end_time: string;
  hall_name: string;
  price: number;
  available_seats: number;
}

const MovieDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [movie, setMovie] = useState<Movie | null>(null);
  const [showtimes, setShowtimes] = useState<Showtime[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      fetchMovieAndShowtimes();
    }
  }, [id]);

  const fetchMovieAndShowtimes = async () => {
    try {
      const { data: movieData, error: movieError } = await supabase
        .from('movies')
        .select('*')
        .eq('id', id)
        .single();

      if (movieError) throw movieError;
      setMovie(movieData);

      const { data: showtimeData, error: showtimeError } = await supabase
        .from('showtimes')
        .select('*')
        .eq('movie_id', id)
        .order('start_time', { ascending: true });

      if (showtimeError) throw showtimeError;
      setShowtimes(showtimeData || []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBooking = (showtimeId: string, endTime: string) => {
    // Check if showtime has ended
    if (new Date(endTime) < new Date()) {
      return; // Don't navigate to booking page
    }
    
    if (!user) {
      navigate('/auth');
      return;
    }
    navigate(`/showtime/${showtimeId}/seats`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse">
            <div className="h-96 bg-muted rounded-lg mb-8" />
            <div className="h-12 bg-muted rounded w-1/2 mb-4" />
            <div className="h-24 bg-muted rounded mb-8" />
          </div>
        </div>
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-8 text-center">
          <h2 className="text-2xl font-bold mb-4">Movie not found</h2>
          <Link to="/">
            <Button>Back to Movies</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8">
        <Link to="/">
          <Button variant="ghost" className="mb-6">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Movies
          </Button>
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
          <div className="lg:col-span-1">
            <Card className="glass-effect border-neon overflow-hidden">
              <img
                src={movie.poster_url}
                alt={movie.title}
                className="w-full h-auto object-cover"
              />
            </Card>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <div>
              <div className="flex items-start justify-between mb-4">
                <h1 className="text-4xl font-bold text-neon mb-2">{movie.title}</h1>
                <div className="flex items-center space-x-2 bg-card px-4 py-2 rounded-full border-neon">
                  <Star className="w-6 h-6 text-warning fill-warning" />
                  <span className="text-2xl font-bold">{movie.rating}</span>
                </div>
              </div>
              
              <div className="flex flex-wrap gap-4 mb-6">
                <Badge variant="secondary" className="text-lg px-4 py-1">
                  {movie.genre}
                </Badge>
                <div className="flex items-center text-muted-foreground">
                  <Clock className="w-5 h-5 mr-2" />
                  <span>{movie.duration} minutes</span>
                </div>
                <div className="flex items-center text-muted-foreground">
                  <Calendar className="w-5 h-5 mr-2" />
                  <span>{format(new Date(movie.release_date), 'MMM d, yyyy')}</span>
                </div>
              </div>
            </div>

            <Card className="glass-effect">
              <CardHeader>
                <CardTitle>Synopsis</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground leading-relaxed">{movie.description}</p>
              </CardContent>
            </Card>
          </div>
        </div>

        <Card className="glass-effect border-neon">
          <CardHeader>
            <CardTitle className="text-2xl text-neon">Available Showtimes</CardTitle>
          </CardHeader>
          <CardContent>
            {showtimes.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No showtimes available for this movie yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {showtimes.map((showtime) => {
                  const isEnded = new Date(showtime.end_time) < new Date();
                  return (
                    <Card
                      key={showtime.id}
                      className={cn(
                        "transition-all glass-effect",
                        !isEnded && "hover:scale-105 cursor-pointer",
                        isEnded && "opacity-50 cursor-not-allowed"
                      )}
                      onClick={() => !isEnded && handleBooking(showtime.id, showtime.end_time)}
                    >
                      <CardContent className="p-6">
                        <div className="mb-4">
                          <div className="text-lg font-semibold text-primary">
                            {format(new Date(showtime.start_time), 'EEEE, MMM d')}
                          </div>
                          <div className="text-2xl font-bold text-neon">
                            {format(new Date(showtime.start_time), 'h:mm a')}
                          </div>
                          {isEnded && (
                            <Badge variant="destructive" className="mt-2">
                              Ended
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">{showtime.hall_name}</span>
                          <span className="text-lg font-bold text-secondary">EGP {showtime.price}</span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-2">
                          {showtime.available_seats} seats available
                        </div>
                        <Button className="w-full mt-4" disabled={isEnded}>
                          {isEnded ? 'Showtime Ended' : 'Select Seats'}
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default MovieDetails;
