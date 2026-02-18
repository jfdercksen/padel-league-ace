import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Pencil, Trash2, UserPlus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import { League, Team, Division, formatDateForInput } from './types';

// League Settings Form Component
interface LeagueSettingsFormProps {
  league: League;
  leagueId: string | undefined;
  onUpdate: () => void;
}

const LeagueSettingsForm = ({ league, leagueId, onUpdate }: LeagueSettingsFormProps) => {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [divisions, setDivisions] = useState<Division[]>([]);
  const [isLoadingDivisions, setIsLoadingDivisions] = useState(true);
  const [isEditingDivision, setIsEditingDivision] = useState<string | null>(null);
  const [newDivisionName, setNewDivisionName] = useState('');
  const [editedDivisionName, setEditedDivisionName] = useState('');
  const [isAddingDivision, setIsAddingDivision] = useState(false);
  const [divisionToDelete, setDivisionToDelete] = useState<string | null>(null);
  const [isDeleteDivisionDialogOpen, setIsDeleteDivisionDialogOpen] = useState(false);
  const [teams, setTeams] = useState<Team[]>([]);

  const fetchDivisionsAndTeams = useCallback(async () => {
    setIsLoadingDivisions(true);
    try {
      // Fetch divisions
      const { data: divisionsData, error: divisionsError } = await supabase
        .from('divisions')
        .select('id, name, level')
        .eq('league_id', leagueId)
        .order('level');

      if (divisionsError) throw divisionsError;
      setDivisions(divisionsData || []);

      // Fetch teams for checking division assignments
      const { data: registrations, error: teamsError } = await supabase
        .from('league_registrations')
        .select(`
          id,
          status,
          team_id,
          division_id,
          team:teams (
            id,
            name,
            player1:profiles!teams_player1_id_fkey (id, full_name),
            player2:profiles!teams_player2_id_fkey (id, full_name)
          ),
          division:divisions (id, name)
        `)
        .eq('league_id', leagueId);

      if (teamsError) throw teamsError;

      const transformedTeams = registrations?.map(reg => ({
        id: reg.team.id,
        name: reg.team.name,
        player1: reg.team.player1,
        player2: reg.team.player2,
        division: reg.division,
        registrations: [{ status: reg.status, id: reg.id }]
      })) || [];

      setTeams(transformedTeams);
    } catch (error) {
      console.error('Error fetching divisions or teams:', error);
      toast({
        title: 'Error',
        description: 'Failed to load divisions. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setIsLoadingDivisions(false);
    }
  }, [leagueId, toast]);

  // Fetch divisions and teams when component mounts
  useEffect(() => {
    if (leagueId) {
      fetchDivisionsAndTeams();
    }
  }, [leagueId, fetchDivisionsAndTeams]);

  // Function to refresh divisions after changes
  const fetchDivisions = async () => {
    try {
      const { data, error } = await supabase
        .from('divisions')
        .select('id, name, level')
        .eq('league_id', leagueId)
        .order('level');

      if (error) throw error;
      setDivisions(data || []);
    } catch (error) {
      console.error('Error refreshing divisions:', error);
    }
  };

  const [formData, setFormData] = useState({
    name: league.name,
    description: league.description || '',
    start_date: formatDateForInput(league.start_date),
    end_date: formatDateForInput(league.end_date),
    status: league.status,
    registration_deadline: formatDateForInput(league.registration_deadline || ''),
    max_teams_per_division: league.max_teams_per_division || '',
    match_format: league.match_format || '',
    entry_fee: league.entry_fee || '',
    currency: league.currency || 'ZAR'
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Create update object without the currency field
      const updateData = {
        name: formData.name,
        description: formData.description || null,
        start_date: formData.start_date,
        end_date: formData.end_date,
        status: formData.status,
        registration_deadline: formData.registration_deadline || null,
        max_teams_per_division: formData.max_teams_per_division ? Number(formData.max_teams_per_division) : null,
        match_format: formData.match_format || null,
        entry_fee: formData.entry_fee ? Number(formData.entry_fee) : null
        // Removed currency field as it doesn't exist in the database
      };

      const { error } = await supabase
        .from('leagues')
        .update(updateData)
        .eq('id', leagueId);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'League settings updated successfully',
        variant: 'default'
      });

      onUpdate(); // Refresh league data
    } catch (error) {
      console.error('Error updating league settings:', error);
      toast({
        title: 'Error',
        description: 'Failed to update league settings. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-4">
        <div>
          <Label htmlFor="name">League Name</Label>
          <Input
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="description">Description</Label>
          <Input
            id="description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            className="mt-1"
          />
          <p className="text-xs text-muted-foreground mt-1">
            Brief description of the league (optional)
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="start_date">Start Date</Label>
            <Input
              id="start_date"
              name="start_date"
              type="date"
              value={formData.start_date}
              onChange={handleChange}
              required
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="end_date">End Date</Label>
            <Input
              id="end_date"
              name="end_date"
              type="date"
              value={formData.end_date}
              onChange={handleChange}
              required
              className="mt-1"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="registration_deadline">Registration Deadline</Label>
            <Input
              id="registration_deadline"
              name="registration_deadline"
              type="date"
              value={formData.registration_deadline}
              onChange={handleChange}
              className="mt-1"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Last day teams can register for the league
            </p>
          </div>
          <div>
            <Label htmlFor="max_teams_per_division">Maximum Teams per Division</Label>
            <Input
              id="max_teams_per_division"
              name="max_teams_per_division"
              type="number"
              min="2"
              value={formData.max_teams_per_division}
              onChange={handleChange}
              className="mt-1"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Limit the number of teams in each division
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="match_format">Match Format</Label>
            <Select
              name="match_format"
              value={formData.match_format.toString()}
              onValueChange={(value) => setFormData(prev => ({ ...prev, match_format: value }))}>
              <SelectTrigger id="match_format" className="mt-1">
                <SelectValue placeholder="Select match format" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="best_of_3">Best of 3 Sets</SelectItem>
                <SelectItem value="best_of_5">Best of 5 Sets</SelectItem>
                <SelectItem value="single_set">Single Set</SelectItem>
                <SelectItem value="timed">Timed Match</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground mt-1">
              Format used for matches in this league
            </p>
          </div>
          <div>
            <Label htmlFor="entry_fee">Entry Fee</Label>
            <div className="flex gap-2 mt-1">
              <div className="w-1/3">
                <Select
                  name="currency"
                  value={formData.currency}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, currency: value }))}
                >
                  <SelectTrigger id="currency">
                    <SelectValue placeholder="Currency" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ZAR">ZAR (R)</SelectItem>
                    <SelectItem value="USD">USD ($)</SelectItem>
                    <SelectItem value="EUR">EUR (€)</SelectItem>
                    <SelectItem value="GBP">GBP (£)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="relative flex-1">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                  {formData.currency === 'ZAR' ? 'R' :
                    formData.currency === 'USD' ? '$' :
                      formData.currency === 'EUR' ? '€' :
                        formData.currency === 'GBP' ? '£' : 'R'}
                </span>
                <Input
                  id="entry_fee"
                  name="entry_fee"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.entry_fee}
                  onChange={handleChange}
                  className="pl-7"
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Fee to join the league (leave empty if free)
            </p>
          </div>
        </div>

        <div>
          <Label htmlFor="status">League Status</Label>
          <Select name="status" value={formData.status} onValueChange={(value) => setFormData(prev => ({ ...prev, status: value }))}>
            <SelectTrigger id="status" className="mt-1">
              <SelectValue placeholder="Select status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="registration_open">Registration Open</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Division Management Section */}
      <div className="border-t pt-6 mt-6">
        <h3 className="text-lg font-medium mb-4">Division Management</h3>

        <div className="space-y-4">
          {/* Existing Divisions */}
          <div className="bg-muted/30 rounded-md p-4">
            <h4 className="text-sm font-medium mb-3">Current Divisions</h4>

            {divisions.length === 0 ? (
              <p className="text-sm text-muted-foreground">No divisions created yet.</p>
            ) : (
              <div className="space-y-2">
                {divisions.map((division) => (
                  <div key={division.id} className="flex items-center justify-between bg-background p-2 rounded-md border">
                    {isEditingDivision === division.id ? (
                      <Input
                        value={editedDivisionName}
                        onChange={(e) => setEditedDivisionName(e.target.value)}
                        className="w-full max-w-xs"
                        autoFocus
                      />
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{division.name}</span>
                        <Badge variant="outline" className="text-xs">Level {division.level}</Badge>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      {isEditingDivision === division.id ? (
                        <>
                          <Button
                            size="sm"
                            variant="default"
                            onClick={async () => {
                              try {
                                const { error } = await supabase
                                  .from('divisions')
                                  .update({ name: editedDivisionName })
                                  .eq('id', division.id);

                                if (error) throw error;

                                toast({
                                  title: 'Success',
                                  description: 'Division name updated',
                                  variant: 'default'
                                });

                                setIsEditingDivision(null);
                                fetchDivisions(); // Refresh divisions
                              } catch (error) {
                                console.error('Error updating division:', error);
                                toast({
                                  title: 'Error',
                                  description: 'Failed to update division',
                                  variant: 'destructive'
                                });
                              }
                            }}
                          >
                            Save
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setIsEditingDivision(null)}
                          >
                            Cancel
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setIsEditingDivision(division.id);
                              setEditedDivisionName(division.name);
                            }}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive hover:bg-destructive/10"
                            onClick={async () => {
                              // Check if division has teams
                              const teamsInDivision = teams.filter(team => team.division?.id === division.id);
                              if (teamsInDivision.length > 0) {
                                toast({
                                  title: 'Cannot Delete',
                                  description: `This division has ${teamsInDivision.length} teams assigned to it. Reassign teams first.`,
                                  variant: 'destructive'
                                });
                                return;
                              }

                              try {
                                const { error } = await supabase
                                  .from('divisions')
                                  .delete()
                                  .eq('id', division.id);

                                if (error) throw error;

                                toast({
                                  title: 'Success',
                                  description: 'Division deleted',
                                  variant: 'default'
                                });

                                fetchDivisions(); // Refresh divisions
                              } catch (error) {
                                console.error('Error deleting division:', error);
                                toast({
                                  title: 'Error',
                                  description: 'Failed to delete division',
                                  variant: 'destructive'
                                });
                              }
                            }}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add New Division */}
          <div className="bg-muted/30 rounded-md p-4">
            <h4 className="text-sm font-medium mb-3">Add New Division</h4>

            {isAddingDivision ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Input
                    value={newDivisionName}
                    onChange={(e) => setNewDivisionName(e.target.value)}
                    placeholder="Division name"
                    className="w-full max-w-xs"
                  />
                  <Select defaultValue={(divisions.length + 1).toString()}>
                    <SelectTrigger className="w-24">
                      <SelectValue placeholder="Level" />
                    </SelectTrigger>
                    <SelectContent>
                      {[...Array(10)].map((_, i) => (
                        <SelectItem key={i} value={(i + 1).toString()}>Level {i + 1}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    onClick={async () => {
                      if (!newDivisionName.trim()) {
                        toast({
                          title: 'Error',
                          description: 'Division name cannot be empty',
                          variant: 'destructive'
                        });
                        return;
                      }

                      try {
                        const { error } = await supabase
                          .from('divisions')
                          .insert({
                            league_id: leagueId,
                            name: newDivisionName,
                            level: divisions.length + 1
                          });

                        if (error) throw error;

                        toast({
                          title: 'Success',
                          description: 'New division added',
                          variant: 'default'
                        });

                        setNewDivisionName('');
                        setIsAddingDivision(false);
                        fetchDivisions(); // Refresh divisions
                      } catch (error) {
                        console.error('Error adding division:', error);
                        toast({
                          title: 'Error',
                          description: 'Failed to add division',
                          variant: 'destructive'
                        });
                      }
                    }}
                  >
                    Add Division
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setIsAddingDivision(false);
                      setNewDivisionName('');
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                variant="outline"
                onClick={() => setIsAddingDivision(true)}
              >
                <UserPlus className="w-4 h-4 mr-2" />
                Add New Division
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-6">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
              Saving...
            </>
          ) : (
            'Save Changes'
          )}
        </Button>
      </div>
    </form>
  );
};

export default LeagueSettingsForm;