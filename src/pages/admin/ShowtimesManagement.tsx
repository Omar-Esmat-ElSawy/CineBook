import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Plus, Trash2, CalendarIcon } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

interface Movie {
  id: string;
  title: string;
}

interface Auditorium {
  id: string;
  name: string;
}

interface Showtime {
  id: string;
  start_time: string;
  end_time: string;
  hall_name: string;
  price: number;
  movies: {
    title: string;
  };
}

const ShowtimesManagement = () => {
  const [showtimes, setShowtimes] = useState<Showtime[]>([]);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [auditoriums, setAuditoriums] = useState<Auditorium[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    movie_id: '',
    start_time: '',
    end_time: '',
    hall_name: '',
    auditorium_id: '',
    price: 0,
  });

  const [startDate, setStartDate] = useState<Date>();
  const [startTime, setStartTime] = useState('12:00');
  const [endDate, setEndDate] = useState<Date>();
  const [endTime, setEndTime] = useState('14:00');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [showtimesRes, moviesRes, auditoriumsRes] = await Promise.all([
        supabase.from('showtimes').select('*, movies(title)').order('start_time', { ascending: true }),
        supabase.from('movies').select('id, title'),
        supabase.from('auditoriums').select('id, name').order('name', { ascending: true }),
      ]);

      if (showtimesRes.error) throw showtimesRes.error;
      if (moviesRes.error) throw moviesRes.error;
      if (auditoriumsRes.error) throw auditoriumsRes.error;

      setShowtimes(showtimesRes.data || []);
      setMovies(moviesRes.data || []);
      setAuditoriums(auditoriumsRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!startDate || !endDate) {
      toast({
        title: 'Error',
        description: 'Please select start and end dates',
        variant: 'destructive',
      });
      return;
    }

    try {
      // Combine date and time for start_time
      const [startHour, startMinute] = startTime.split(':');
      const startDateTime = new Date(startDate);
      startDateTime.setHours(parseInt(startHour), parseInt(startMinute), 0, 0);

      // Combine date and time for end_time
      const [endHour, endMinute] = endTime.split(':');
      const endDateTime = new Date(endDate);
      endDateTime.setHours(parseInt(endHour), parseInt(endMinute), 0, 0);

      const showtimeData = {
        ...formData,
        start_time: startDateTime.toISOString(),
        end_time: endDateTime.toISOString(),
      };

      const { data: newShowtime, error: showtimeError } = await supabase
        .from('showtimes')
        .insert([showtimeData])
        .select()
        .single();

      if (showtimeError) throw showtimeError;

      if (newShowtime) {
        // Get auditorium details to determine seat count
        const { data: auditorium, error: auditoriumError } = await supabase
          .from('auditoriums')
          .select('total_seats')
          .eq('id', formData.auditorium_id)
          .single();

        if (auditoriumError) throw auditoriumError;

        const totalSeats = auditorium.total_seats || 80;
        const seatsPerRow = 10;
        const totalRows = Math.ceil(totalSeats / seatsPerRow);

        // Create seats based on auditorium capacity
        const seats = [];
        let seatCount = 0;
        for (let row = 0; row < totalRows; row++) {
          const seatsInThisRow = Math.min(seatsPerRow, totalSeats - seatCount);
          for (let num = 1; num <= seatsInThisRow; num++) {
            seats.push({
              showtime_id: newShowtime.id,
              row_number: String.fromCharCode(65 + row), // A, B, C, etc.
              seat_number: num.toString(),
              is_booked: false,
            });
            seatCount++;
          }
        }

        const { error: seatsError } = await supabase.from('seats').insert(seats);
        if (seatsError) throw seatsError;
      }

      toast({ title: 'Showtime added successfully' });
      setIsDialogOpen(false);
      resetForm();
      fetchData();
    } catch (error) {
      console.error('Error saving showtime:', error);
      toast({
        title: 'Error',
        description: 'Failed to save showtime',
        variant: 'destructive',
      });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this showtime?')) return;

    try {
      const { error } = await supabase.from('showtimes').delete().eq('id', id);
      if (error) throw error;
      toast({ title: 'Showtime deleted successfully' });
      fetchData();
    } catch (error) {
      console.error('Error deleting showtime:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete showtime',
        variant: 'destructive',
      });
    }
  };

  const resetForm = () => {
    setFormData({
      movie_id: '',
      start_time: '',
      end_time: '',
      hall_name: '',
      auditorium_id: '',
      price: 0,
    });
    setStartDate(undefined);
    setStartTime('12:00');
    setEndDate(undefined);
    setEndTime('14:00');
  };

  const calculateEndTime = (startTime: string, duration: number = 120) => {
    const start = new Date(startTime);
    const end = new Date(start.getTime() + duration * 60000);
    return end.toISOString().slice(0, 16);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-neon">Showtimes Management</h2>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="mr-2 h-4 w-4" />
              Add Showtime
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Showtime</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="movie">Movie</Label>
                <Select
                  value={formData.movie_id}
                  onValueChange={(value) => setFormData({ ...formData, movie_id: value })}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a movie" />
                  </SelectTrigger>
                  <SelectContent>
                    {movies.map((movie) => (
                      <SelectItem key={movie.id} value={movie.id}>
                        {movie.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Start Date & Time</Label>
                <div className="flex gap-2">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          'flex-1 justify-start text-left font-normal',
                          !startDate && 'text-muted-foreground'
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {startDate ? format(startDate, 'PPP') : <span>Pick a date</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={startDate}
                        onSelect={(date) => {
                          setStartDate(date);
                          if (date && !endDate) {
                            const calculatedEnd = new Date(date);
                            calculatedEnd.setHours(calculatedEnd.getHours() + 2);
                            setEndDate(calculatedEnd);
                          }
                        }}
                        disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                        initialFocus
                        className={cn('p-3 pointer-events-auto')}
                      />
                    </PopoverContent>
                  </Popover>
                  <Input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-32"
                    required
                  />
                </div>
              </div>
              <div>
                <Label>End Date & Time</Label>
                <div className="flex gap-2">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          'flex-1 justify-start text-left font-normal',
                          !endDate && 'text-muted-foreground'
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {endDate ? format(endDate, 'PPP') : <span>Pick a date</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={endDate}
                        onSelect={setEndDate}
                        disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                        initialFocus
                        className={cn('p-3 pointer-events-auto')}
                      />
                    </PopoverContent>
                  </Popover>
                  <Input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-32"
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="hall">Hall Name</Label>
                  <Select
                    value={formData.auditorium_id}
                    onValueChange={(value) => {
                      const selectedAuditorium = auditoriums.find(a => a.id === value);
                      setFormData({ 
                        ...formData, 
                        auditorium_id: value,
                        hall_name: selectedAuditorium?.name || ''
                      });
                    }}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a hall" />
                    </SelectTrigger>
                    <SelectContent>
                      {auditoriums.map((auditorium) => (
                        <SelectItem key={auditorium.id} value={auditorium.id}>
                          {auditorium.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="price">Price (EGP)</Label>
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) })}
                    required
                  />
                </div>
              </div>
              <div className="flex gap-2 justify-end">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Add Showtime</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-4">
        {loading ? (
          [...Array(5)].map((_, i) => (
            <Card key={i} className="animate-pulse glass-effect">
              <CardContent className="p-6">
                <div className="h-20 bg-muted rounded" />
              </CardContent>
            </Card>
          ))
        ) : (
          showtimes.map((showtime) => (
            <Card key={showtime.id} className="glass-effect border-neon">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-2">
                    <h3 className="text-xl font-bold text-neon">{showtime.movies.title}</h3>
                    <div className="flex gap-4 text-sm text-muted-foreground">
                      <span>{format(new Date(showtime.start_time), 'MMM d, yyyy')}</span>
                      <span>{format(new Date(showtime.start_time), 'h:mm a')}</span>
                      <span>{showtime.hall_name}</span>
                      <span className="font-bold text-secondary">EGP {showtime.price}</span>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDelete(showtime.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

export default ShowtimesManagement;
