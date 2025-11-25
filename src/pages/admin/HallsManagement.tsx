import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Plus, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

interface Auditorium {
  id: string;
  name: string;
  description: string | null;
  total_seats: number;
  amenities: string[] | null;
  created_at: string;
}

const HallsManagement = () => {
  const [auditoriums, setAuditoriums] = useState<Auditorium[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    total_seats: 80,
    amenities: '',
  });

  useEffect(() => {
    fetchAuditoriums();
  }, []);

  const fetchAuditoriums = async () => {
    try {
      const { data, error } = await supabase
        .from('auditoriums')
        .select('*')
        .order('name', { ascending: true });

      if (error) throw error;
      setAuditoriums(data || []);
    } catch (error) {
      console.error('Error fetching auditoriums:', error);
      toast({
        title: 'Error',
        description: 'Failed to load auditoriums',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const amenitiesArray = formData.amenities
        ? formData.amenities.split(',').map(a => a.trim()).filter(Boolean)
        : null;

      const { error } = await supabase.from('auditoriums').insert([
        {
          name: formData.name,
          description: formData.description || null,
          total_seats: formData.total_seats,
          amenities: amenitiesArray,
        },
      ]);

      if (error) throw error;

      toast({ title: 'Hall added successfully' });
      setIsDialogOpen(false);
      resetForm();
      fetchAuditoriums();
    } catch (error) {
      console.error('Error saving auditorium:', error);
      toast({
        title: 'Error',
        description: 'Failed to save hall',
        variant: 'destructive',
      });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this hall?')) return;

    try {
      const { error } = await supabase.from('auditoriums').delete().eq('id', id);
      if (error) throw error;
      toast({ title: 'Hall deleted successfully' });
      fetchAuditoriums();
    } catch (error) {
      console.error('Error deleting auditorium:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete hall',
        variant: 'destructive',
      });
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      total_seats: 80,
      amenities: '',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-neon">Halls Management</h2>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="mr-2 h-4 w-4" />
              Add Hall
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Hall</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name">Hall Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Hall 1"
                  required
                />
              </div>
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Enter hall description..."
                  rows={3}
                />
              </div>
              <div>
                <Label htmlFor="total_seats">Total Seats</Label>
                <Input
                  id="total_seats"
                  type="number"
                  min="1"
                  value={formData.total_seats}
                  onChange={(e) => setFormData({ ...formData, total_seats: parseInt(e.target.value) })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="amenities">Amenities (comma-separated)</Label>
                <Input
                  id="amenities"
                  value={formData.amenities}
                  onChange={(e) => setFormData({ ...formData, amenities: e.target.value })}
                  placeholder="3D, IMAX, Dolby Atmos"
                />
              </div>
              <div className="flex gap-2 justify-end">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Add Hall</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {loading ? (
          [...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse glass-effect">
              <CardContent className="p-6">
                <div className="h-32 bg-muted rounded" />
              </CardContent>
            </Card>
          ))
        ) : (
          auditoriums.map((auditorium) => (
            <Card key={auditorium.id} className="glass-effect border-neon">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="space-y-2 flex-1">
                    <h3 className="text-xl font-bold text-neon">{auditorium.name}</h3>
                    {auditorium.description && (
                      <p className="text-sm text-muted-foreground">{auditorium.description}</p>
                    )}
                    <div className="flex flex-wrap gap-3 text-sm">
                      <span className="text-muted-foreground">
                        <span className="font-semibold">Seats:</span> {auditorium.total_seats}
                      </span>
                    </div>
                    {auditorium.amenities && auditorium.amenities.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {auditorium.amenities.map((amenity, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-1 text-xs rounded bg-secondary/20 text-secondary"
                          >
                            {amenity}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDelete(auditorium.id)}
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

export default HallsManagement;
